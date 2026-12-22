"""LoRA fine-tune of an open Qwen3 model on LIT's own data.

    pip install -e ".[lora]"
    python finetune_lora.py                                  # Qwen3-4B (smarter), one Kaggle T4, ~2-4 h
    python finetune_lora.py --base Qwen/Qwen3-1.7B           # cheaper to serve on a CPU server
    python finetune_lora.py --merge                          # also write the full merged model

Data: data/lit_instructions.jsonl (website, prices, knowledge notes, plus
data/learned.jsonl from auto-learning when present). Every 10th row is held
out for evaluate.py. Only small adapter matrices are trained (Creation Map §9),
which keeps the base model's general ability. Qwen3 is Apache-2.0: commercial
use and modification are allowed; keep its licence and notice with the model.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
SYSTEM = "You are Logic Super Intelligence by Logic Intelligence Technologies, Coimbatore. Answer accurately and concisely."


def load_rows() -> list[dict]:
    rows = [json.loads(line) for line in (DATA / "lit_instructions.jsonl").read_text().splitlines() if line.strip()]
    return [r for r in rows if r.get("question") and r.get("answer")]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--base", default="Qwen/Qwen3-4B")
    p.add_argument("--epochs", type=int, default=2)
    p.add_argument("--r", type=int, default=16)
    p.add_argument("--lr", type=float, default=2e-4)
    p.add_argument("--batch", type=int, default=2)
    p.add_argument("--accum", type=int, default=8)
    p.add_argument("--max-len", type=int, default=1024)
    p.add_argument("--out", default="checkpoints/logic-lora")
    p.add_argument("--max-steps", type=int, default=-1, help="stop early (smoke tests)")
    p.add_argument("--merge", action="store_true", help="also save the merged full model (large)")
    args = p.parse_args()

    import torch
    from datasets import Dataset
    from peft import LoraConfig, get_peft_model
    from transformers import (
        AutoModelForCausalLM,
        AutoTokenizer,
        DataCollatorForLanguageModeling,
        Trainer,
        TrainingArguments,
    )

    rows = load_rows()
    train_rows = [r for i, r in enumerate(rows) if i % 10 != 0]  # every 10th row is held out for evaluate.py
    tok = AutoTokenizer.from_pretrained(args.base)
    tok.pad_token = tok.pad_token or tok.eos_token

    def render(r: dict) -> dict:
        msgs = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": r["question"]}, {"role": "assistant", "content": r["answer"]}]
        try:  # Qwen3: train direct answers, not thinking traces
            text = tok.apply_chat_template(msgs, tokenize=False, enable_thinking=False)
        except TypeError:
            text = tok.apply_chat_template(msgs, tokenize=False)
        return tok(text, truncation=True, max_length=args.max_len)

    ds = Dataset.from_list(train_rows).map(render, remove_columns=list(train_rows[0].keys()))
    gpu = torch.cuda.is_available()
    model = AutoModelForCausalLM.from_pretrained(args.base, torch_dtype=torch.float16 if gpu else torch.float32)
    model.gradient_checkpointing_enable()
    model.enable_input_require_grads()
    model = get_peft_model(
        model,
        LoraConfig(r=args.r, lora_alpha=2 * args.r, lora_dropout=0.05, target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "up_proj", "down_proj", "gate_proj"], task_type="CAUSAL_LM"),
    )
    model.print_trainable_parameters()
    trainer = Trainer(
        model=model,
        args=TrainingArguments(
            output_dir=args.out,
            num_train_epochs=args.epochs,
            per_device_train_batch_size=args.batch,
            gradient_accumulation_steps=args.accum,
            learning_rate=args.lr,
            lr_scheduler_type="cosine",
            warmup_steps=10,
            logging_steps=10,
            save_strategy="no",
            fp16=gpu,
            report_to=[],
            max_steps=args.max_steps,
        ),
        train_dataset=ds,
        data_collator=DataCollatorForLanguageModeling(tok, mlm=False),
    )
    trainer.train()
    model.save_pretrained(f"{args.out}/adapter")  # small: upload/store this
    tok.save_pretrained(f"{args.out}/adapter")
    (Path(args.out) / "adapter" / "BASE_MODEL.txt").write_text(args.base + "\n")
    print(f"Adapter saved to {args.out}/adapter (base: {args.base})")
    if args.merge:
        merged = model.merge_and_unload()
        merged.save_pretrained(f"{args.out}/merged", safe_serialization=True)
        tok.save_pretrained(f"{args.out}/merged")
        print(f"Merged model saved to {args.out}/merged. Next: ./export_gguf.sh {args.out}/merged")


if __name__ == "__main__":
    main()
