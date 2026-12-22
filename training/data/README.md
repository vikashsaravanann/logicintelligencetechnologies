# Training data

`npm run training:corpus` (from the repo root) writes two files here from LIT's own
published content — services, products, prices, policies, docs, blog and the
founder's knowledge notes:

- `lit_corpus.txt` — plain text for pre-training (`train.py --data lit`).
- `lit_instructions.jsonl` — question/answer pairs for LoRA fine-tuning (`finetune_lora.py`).

These files are generated, not committed. Only use data LIT owns or has the right to
train on. Public corpora (`--data tinystories` / `--data fineweb-edu`) are downloaded
from Hugging Face under their own licences.
