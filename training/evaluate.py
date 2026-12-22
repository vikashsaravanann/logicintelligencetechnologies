"""Evaluation gate: does a LIT-trained model beat the current engine on LIT's facts?

    python evaluate.py --own checkpoints/logic-micro-lit                         # from-scratch checkpoint
    python evaluate.py --endpoint https://host/v1 --model logic-own-1 --key $KEY # a served model (LoRA etc.)
    python evaluate.py --endpoint https://api.logicintelligencetechnologies.in/v1 --model logic-core-1.0 --key $LSI_KEY

Uses the golden questions in data/lit_instructions.jsonl (held-out split) and
scores how many expected key facts (prices, names, pages) each answer contains.
Set LOGIC_OWN_MODEL_PRIMARY=1 in production only when the own model's score is
at least the current engine's score (Creation Map §17 step 9: evaluate).
"""

from __future__ import annotations

import argparse
import json
import re
import urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"


def facts(answer: str) -> list[str]:
    """Key facts worth checking: rupee amounts, /paths and Capitalised Names."""
    out = re.findall(r"₹\s?[\d,]+", answer) + re.findall(r"(?<![\w/])/[a-z][a-z0-9/-]+", answer)
    out += re.findall(r"\b(?:Logic Voice|Groundline|Health Care|Campus Drivers|Logic Super Intelligence|Coimbatore)\b", answer)
    return sorted(set(f.replace(" ", "") for f in out))


def score(expected: str, got: str) -> float:
    want = facts(expected)
    if not want:
        # No prices/pages/names to check: score overlap of the answer's 10 longest distinct words.
        terms = sorted({w.lower() for w in re.findall(r"[A-Za-z]{6,}", expected)}, key=len, reverse=True)[:10]
        low = got.lower()
        return sum(1 for t in terms if t in low) / len(terms) if terms else 0.0
    have = got.replace(" ", "")
    return sum(1 for f in want if f in have) / len(want)


def ask_endpoint(endpoint: str, model: str, key: str, question: str) -> str:
    body = json.dumps({"model": model, "messages": [{"role": "user", "content": question}], "max_tokens": 300}).encode()
    req = urllib.request.Request(f"{endpoint.rstrip('/')}/chat/completions", data=body, headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())["choices"][0]["message"]["content"]


def ask_own(run: Path):
    import torch
    from safetensors.torch import load_file

    from lit_llm.model import LogicConfig, LogicLM
    from lit_llm.tokenizer import BPETokenizer

    meta = json.loads((run / "training.json").read_text())
    tok = BPETokenizer.load(run / "tokenizer.json")
    model = LogicLM(LogicConfig(**meta["model"]))
    model.load_state_dict(load_file(run / "model.safetensors"), strict=False)
    model.head.weight = model.tok.weight
    model.eval()

    def ask(q: str) -> str:
        prompt = f"<|user|>{q}<|assistant|>"
        ids = torch.tensor([tok.encode(prompt)[-model.cfg.context + 120 :]])
        out = model.generate(ids, 120, temperature=0.3, stop_id=tok.special.get("<|endoftext|>"))
        return tok.decode(out[0, ids.shape[1] :].tolist())

    return ask


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--own", type=Path)
    p.add_argument("--endpoint")
    p.add_argument("--model")
    p.add_argument("--key")
    p.add_argument("--limit", type=int, default=60)
    args = p.parse_args()
    rows = [json.loads(line) for line in (DATA / "lit_instructions.jsonl").read_text().splitlines() if line.strip()]
    held_out = [r for i, r in enumerate(rows) if i % 10 == 0][: args.limit]  # same 10% never used by finetune_lora.py
    if args.own:
        ask = ask_own(args.own)
    elif args.endpoint and args.model and args.key:
        def ask(q: str) -> str:
            return ask_endpoint(args.endpoint, args.model, args.key, q)
    else:
        raise SystemExit("give --own <checkpoint dir> or --endpoint/--model/--key")
    total = 0.0
    for r in held_out:
        got = ask(r["question"])
        s = score(r["answer"], got)
        total += s
        print(f"{s:.2f}  {r['question'][:70]}")
    print(f"\nFACT SCORE: {total / max(1, len(held_out)):.3f} on {len(held_out)} held-out questions")


if __name__ == "__main__":
    main()
