"""Pre-train a Logic model from scratch.

    python train.py --preset logic-nano --data lit            # minutes, LIT's own text
    python train.py --preset logic-micro --data tinystories   # hours on one Kaggle T4
    python train.py --preset logic-small --data fineweb-edu --batch 8 --accum 8   # one T4, ~1-2 days

The loop is the one in the Creation Map §5: predict -> loss -> backpropagate ->
gradient step (AdamW) -> repeat, with warm-up + cosine learning rate, gradient
clipping, mixed precision on GPU and held-out validation loss.
Checkpoints are written as safetensors with a model card.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import time
from pathlib import Path

import numpy as np
import torch
from safetensors.torch import save_file

from lit_llm.data import DATA, encode_to_file, get_batch, load_text, split
from lit_llm.model import PRESETS, LogicConfig, LogicLM
from lit_llm.tokenizer import BPETokenizer

OUT = Path(__file__).resolve().parent / "checkpoints"


def lr_at(step: int, warmup: int, total: int, peak: float) -> float:
    if step < warmup:
        return peak * (step + 1) / warmup
    progress = min(1.0, (step - warmup) / max(1, total - warmup))
    return peak * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * progress)))


@torch.no_grad()
def evaluate(model: LogicLM, ids: np.ndarray, cfg: LogicConfig, device: str, batches: int = 20) -> float:
    model.eval()
    rng = np.random.default_rng(0)  # same validation batches every time
    losses = []
    for _ in range(batches):
        x, y = get_batch(ids, 8, cfg.context, device, rng)
        with torch.autocast(device_type="cuda", dtype=torch.float16, enabled=device.startswith("cuda")):
            _, loss = model(x, y)
        losses.append(float(loss))
    model.train()
    return float(np.mean(losses))


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--preset", default="logic-nano", choices=sorted(PRESETS))
    p.add_argument("--data", default="lit", help="lit | tinystories | fineweb-edu")
    p.add_argument("--steps", type=int, default=3000)
    p.add_argument("--batch", type=int, default=32)
    p.add_argument("--accum", type=int, default=1, help="gradient accumulation steps")
    p.add_argument("--lr", type=float, default=6e-4)
    p.add_argument("--warmup", type=int, default=200)
    p.add_argument("--max-chars", type=int, default=200_000_000)
    p.add_argument("--seed", type=int, default=1337)
    p.add_argument("--private", action="store_true", help="never print generated text (public CI logs)")
    p.add_argument("--vocab", type=int, default=0, help="override the preset vocabulary size")
    p.add_argument("--tokenizer-chars", type=int, default=2_000_000, help="characters used to train the tokenizer")
    args = p.parse_args()

    torch.manual_seed(args.seed)
    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    cfg = PRESETS[args.preset]
    if args.vocab:
        cfg = LogicConfig(**{**cfg.to_dict(), "vocab_size": args.vocab})
    run = OUT / f"{cfg.name}-{args.data}"
    run.mkdir(parents=True, exist_ok=True)

    # 1) Tokenizer, trained from scratch on (a slice of) the same corpus.
    text = load_text(args.data, args.max_chars)
    tok_path = run / "tokenizer.json"
    tok = BPETokenizer.load(tok_path) if tok_path.exists() else None
    if tok is None or tok.vocab_size != cfg.vocab_size:
        tok = BPETokenizer()
        tok.train(text[:args.tokenizer_chars], cfg.vocab_size, verbose=True)
        tok.save(tok_path)
    cfg = LogicConfig(**{**cfg.to_dict(), "vocab_size": tok.vocab_size})

    # 2) Encode once; hold out the end of the corpus.
    digest = hashlib.sha256(text.encode("utf-8") + tok_path.read_bytes()).hexdigest()[:12]
    bin_path = DATA / f"{args.data}-{cfg.vocab_size}-{digest}.bin"  # new text or tokenizer -> re-encode
    ids = np.fromfile(bin_path, dtype=np.uint16) if bin_path.exists() else encode_to_file(tok, text, bin_path)
    train_ids, val_ids = split(ids)
    print(f"{len(ids):,} tokens · vocab {tok.vocab_size} · device {device}")

    # 3) Model from random weights.
    model = LogicLM(cfg).to(device)
    print(f"{cfg.name}: {model.n_params() / 1e6:.1f}M parameters")
    decay = [p for n, p in model.named_parameters() if p.dim() >= 2]
    no_decay = [p for n, p in model.named_parameters() if p.dim() < 2]
    opt = torch.optim.AdamW([{"params": decay, "weight_decay": 0.1}, {"params": no_decay, "weight_decay": 0.0}], lr=args.lr, betas=(0.9, 0.95))
    scaler = torch.amp.GradScaler("cuda", enabled=device.startswith("cuda"))
    rng = np.random.default_rng(args.seed)

    history = []
    best = float("inf")
    t0 = time.time()
    for step in range(args.steps):
        for g in opt.param_groups:
            g["lr"] = lr_at(step, args.warmup, args.steps, args.lr)
        for _ in range(args.accum):
            x, y = get_batch(train_ids, args.batch, cfg.context, device, rng)
            with torch.autocast(device_type="cuda", dtype=torch.float16, enabled=device.startswith("cuda")):
                _, loss = model(x, y)
            scaler.scale(loss / args.accum).backward()  # backpropagation (chain rule)
        scaler.unscale_(opt)
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        scaler.step(opt)  # w <- w - lr * grad (AdamW)
        scaler.update()
        opt.zero_grad(set_to_none=True)

        if step % 100 == 0 or step == args.steps - 1:
            val = evaluate(model, val_ids, cfg, device)
            history.append({"step": step, "train_loss": float(loss), "val_loss": val, "val_ppl": math.exp(min(val, 20))})
            print(f"step {step:>6} · train {float(loss):.3f} · val {val:.3f} · ppl {math.exp(min(val, 20)):.1f} · {time.time() - t0:.0f}s")
            if val < best:
                best = val
                save_file({k: v.detach().cpu().contiguous() for k, v in model.state_dict().items() if k != "head.weight"}, run / "model.safetensors")

    meta = {
        "model": cfg.to_dict(),
        "parameters": model.n_params(),
        "data": args.data,
        "tokens": len(ids),
        "steps": args.steps,
        "best_val_loss": best,
        "history": history,
        "trained_from_scratch": True,
        "organisation": "Logic Intelligence Technologies",
    }
    (run / "training.json").write_text(json.dumps(meta, indent=2))
    (run / "MODEL_CARD.md").write_text(model_card(meta))
    if not args.private:  # a model trained on user chats could echo them; keep CI logs clean
        prompt = "Logic Intelligence Technologies"
        out = model.generate(torch.tensor([tok.encode(prompt)], device=device), 80)
        print("\nSample:\n" + tok.decode(out[0].tolist()))
    print(f"\nSaved to {run}")


def model_card(meta: dict) -> str:
    m = meta["model"]
    return f"""# {m['name']} (Logic Intelligence Technologies)

Trained from scratch with the LIT training kit — tokenizer, weights and training loop are LIT's own.

| | |
|---|---|
| Parameters | {meta['parameters'] / 1e6:.1f}M |
| Layers / heads / width | {m['n_layer']} / {m['n_head']} / {m['n_embd']} |
| Context | {m['context']} tokens |
| Vocabulary | {m['vocab_size']} (byte-level BPE, trained from scratch) |
| Training data | {meta['data']} · {meta['tokens']:,} tokens |
| Steps | {meta['steps']} |
| Best validation loss | {meta['best_val_loss']:.3f} (perplexity {math.exp(min(meta['best_val_loss'], 20)):.1f}) |

## Intended use
Research and evaluation inside LIT. Small from-scratch models learn LIT's wording and
facts but are not general assistants. A model only serves Logic Super Intelligence
users after `evaluate.py` shows it beats the current engine on LIT's evaluation set.

## Limitations
Can produce wrong or made-up text. No safety tuning. Not for medical, legal or financial advice.
"""


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    main()
