"""Level 3: LoRA fine-tune an open-weight model on LIT's own question/answer data.

    pip install -e ".[lora]"
    python finetune_lora.py --base Qwen/Qwen2.5-0.5B-Instruct --epochs 3        # one Kaggle T4
    python finetune_lora.py --base Qwen/Qwen2.5-1.5B-Instruct --epochs 2 --r 16 # T4, smaller batch

Only small adapter matrices are trained (Creation Map §9 / Item 99: LoRA), so
the base model's general ability is kept and catastrophic forgetting is reduced
(Item 72). Use a base model whose licence allows commercial use and check it
before shipping. The merged model is written in safetensors for any
OpenAI-compatible host; set LOGIC_OWN_MODEL_* to serve it after evaluate.py.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
SYSTEM = "You are Logic Super Intelligence by Logic Intelligence Technologies, Coimbatore. Answer accurately and concisely."


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--base", default="Qwen/Qwen2.5-0.5B-Instruct")
    p.add_argument("--epochs", type=int, default=3)
    p.add_argument("--r", type=int, default=16)
    p.add_argument("--lr", type=float, default=2e-4)
    p.add_argument("--batch", type=int, default=8)
    p.add_argument("--out", default="checkpoints/logic-lora")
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

    rows = [json.loads(line) for line in (DATA / "lit_instructions.jsonl").read_text().splitlines() if line.strip()]
    train_rows = [r for i, r in enumerate(rows) if i % 10 != 0]  # every 10th row is held out for evaluate.py
    tok = AutoTokenizer.from_pretrained(args.base)
    tok.pad_token = tok.pad_token or tok.eos_token

    def render(r: dict) -> dict:
        msgs = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": r["question"]}, {"role": "assistant", "content": r["answer"]}]
        return tok(tok.apply_chat_template(msgs, tokenize=False), truncation=True, max_length=768)

    ds = Dataset.from_list(train_rows).map(render, remove_columns=["question", "answer", "source"])
    fp16 = torch.cuda.is_available()
    model = AutoModelForCausalLM.from_pretrained(args.base, torch_dtype=torch.float16 if fp16 else torch.float32)
    model = get_peft_model(model, LoraConfig(r=args.r, lora_alpha=2 * args.r, lora_dropout=0.05, target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "up_proj", "down_proj", "gate_proj"], task_type="CAUSAL_LM"))
    model.print_trainable_parameters()
    trainer = Trainer(
        model=model,
        args=TrainingArguments(output_dir=args.out, num_train_epochs=args.epochs, per_device_train_batch_size=args.batch, gradient_accumulation_steps=2, learning_rate=args.lr, lr_scheduler_type="cosine", warmup_ratio=0.05, logging_steps=10, save_strategy="epoch", fp16=fp16, report_to=[]),
        train_dataset=ds,
        data_collator=DataCollatorForLanguageModeling(tok, mlm=False),
    )
    trainer.train()
    merged = model.merge_and_unload()
    merged.save_pretrained(f"{args.out}/merged", safe_serialization=True)
    tok.save_pretrained(f"{args.out}/merged")
    print(f"Merged model saved to {args.out}/merged (safetensors). Next: python evaluate.py --endpoint <host> --model <id> --key <key>")


if __name__ == "__main__":
    main()
