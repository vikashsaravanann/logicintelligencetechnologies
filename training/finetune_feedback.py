"""Learn from thumbs up / thumbs down (KTO preference training).

    pip install -e ".[lora]"
    python finetune_feedback.py --adapter checkpoints/logic-lora/adapter

Data: data/feedback.jsonl from the auto-learning export ({"prompt","completion",
"label"}), built only from consented ratings and opted-in users. KTO learns
from single good/bad labels, so no paired answers are needed. Starts from the
LoRA adapter made by finetune_lora.py and writes an improved adapter.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--adapter", default="checkpoints/logic-lora/adapter")
    p.add_argument("--out", default="checkpoints/logic-kto")
    p.add_argument("--epochs", type=int, default=1)
    p.add_argument("--max-steps", type=int, default=-1, help="stop early (smoke tests)")
    p.add_argument("--min-rows", type=int, default=50, help="skip training when there is too little feedback")
    args = p.parse_args()

    rows = [json.loads(line) for line in (DATA / "feedback.jsonl").read_text().splitlines() if line.strip()]
    rows = [r for r in rows if r.get("prompt") and r.get("completion") and isinstance(r.get("label"), bool)]
    if len(rows) < args.min_rows:
        print(f"Only {len(rows)} feedback rows; need {args.min_rows}. Skipping.")
        return

    import torch
    from datasets import Dataset
    from peft import AutoPeftModelForCausalLM
    from transformers import AutoTokenizer
    from trl import KTOConfig, KTOTrainer

    base = (Path(args.adapter) / "BASE_MODEL.txt").read_text().strip()
    tok = AutoTokenizer.from_pretrained(args.adapter)
    gpu = torch.cuda.is_available()
    # Same memory ceiling as the LoRA stage: a 4B base at float16 does not fit on a
    # free T4 once KTO holds a reference copy too, so load the frozen base in 4 bits.
    quant = None
    if gpu:
        try:
            from transformers import BitsAndBytesConfig

            quant = BitsAndBytesConfig(
                load_in_4bit=True,
                bnb_4bit_quant_type="nf4",
                bnb_4bit_use_double_quant=True,
                bnb_4bit_compute_dtype=torch.float16,
            )
        except ImportError:
            print("bitsandbytes not installed, loading at float16 instead of 4-bit")
    model = AutoPeftModelForCausalLM.from_pretrained(
        args.adapter,
        is_trainable=True,
        torch_dtype=torch.float16 if gpu else torch.float32,
        **({"quantization_config": quant, "device_map": {"": 0}} if quant is not None else {}),
    )
    ds = Dataset.from_list([{"prompt": [{"role": "user", "content": r["prompt"]}], "completion": [{"role": "assistant", "content": r["completion"]}], "label": r["label"]} for r in rows])
    trainer = KTOTrainer(
        model=model,
        args=KTOConfig(output_dir=args.out, num_train_epochs=args.epochs, per_device_train_batch_size=2, gradient_accumulation_steps=8, learning_rate=5e-6, fp16=gpu, report_to=[], save_strategy="no", max_steps=args.max_steps),
        train_dataset=ds,
        processing_class=tok,
    )
    trainer.train()
    model.save_pretrained(f"{args.out}/adapter")
    tok.save_pretrained(f"{args.out}/adapter")
    (Path(args.out) / "adapter" / "BASE_MODEL.txt").write_text(base + "\n")
    print(f"Feedback-tuned adapter saved to {args.out}/adapter ({len(rows)} rows)")


if __name__ == "__main__":
    main()
