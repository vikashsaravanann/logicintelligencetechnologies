# LIT Training Kit: Logic models of our own

So that Logic Super Intelligence never depends on one outside AI provider, this kit lets
LIT build its own models, following the Creation Map in Logic's knowledge
(`/docs/concepts`):

`numbers → neuron → layer → network → attention → transformer → LLM → assistant`

Everything here is LIT's own: the tokenizer, the model code, the training loop and the
weights. Nothing is downloaded except, if you choose, a public text corpus or an
open base model for fine-tuning.

> This folder uses PyTorch, so it is kept apart from `services/`, where only
> uv / Ruff / pydantic / tiktoken / safetensors are allowed (CLAUDE.md §5).
> It is never deployed to Vercel.

## The three levels

| Level | What it makes | Script | Hardware |
|---|---|---|---|
| **From scratch** | A new Logic model, every weight learned by LIT | `train.py` | Laptop (nano) → Kaggle T4 (micro, small) |
| **Fine-tune (LoRA)** | An open model adapted to LIT's facts and voice | `finetune_lora.py` | 1× Kaggle T4 |
| **Serve** | Either model behind an OpenAI-compatible URL; Logic uses it automatically | env vars below | Any GPU host |

## 1. Make the training data

From the repo root:

```bash
npm run training:corpus
```

This writes `data/lit_corpus.txt` (website docs, the founder's knowledge notes and
Q&A in chat format) and `data/lit_instructions.jsonl` (about 300 question/answer pairs).
Only public website content is used; no client data, leads or portal content.

## 2. Train a Logic model from scratch

```bash
cd training
python -m venv .venv && .venv/bin/pip install -e ".[dev]"
.venv/bin/python train.py --preset logic-nano --data lit --steps 600 --vocab 1024
```

What happens, in Creation Map order:

1. **Tokenizer** — byte-level BPE trained from scratch (`lit_llm/tokenizer.py`). Tamil,
   English, Tanglish and code all work; there is no "unknown" token.
2. **Model** — a GPT-style transformer from random weights (`lit_llm/model.py`):
   embeddings, causal self-attention, MLP layers, residuals, LayerNorm, weight tying.
3. **Training** — predict the next token → cross-entropy loss → backpropagation →
   AdamW step, with warm-up + cosine learning rate, gradient clipping and mixed precision on GPU.
4. **Validation** — the last 5% of the corpus is never trained on; its loss and perplexity are logged.
5. **Output** — `checkpoints/<name>/model.safetensors`, `tokenizer.json`, `training.json`, `MODEL_CARD.md`.

Measured on a MacBook (Apple GPU), 23 Dec 2026: `logic-nano` (3.4M parameters), 600 steps,
**92 seconds**, validation perplexity **1,085 → 28.8**.

| Preset | Parameters | Typical run |
|---|---|---|
| `logic-nano` | ~3–4M | minutes on a laptop |
| `logic-micro` | ~30M | a few hours on one T4 (`--data tinystories` or `lit`) |
| `logic-small` | ~110M (GPT-2 small scale) | 1–2 days on one T4 with `--data fineweb-edu --batch 8 --accum 8` |

Public corpora need `pip install -e ".[public-data]"`.

## 3. Fine-tune an open model on LIT data (LoRA)

```bash
.venv/bin/pip install -e ".[lora]"
.venv/bin/python finetune_lora.py --base Qwen/Qwen2.5-0.5B-Instruct --epochs 3
```

Only small adapter matrices are trained, so the base model keeps its general ability
(less "catastrophic forgetting"). The merged model is saved in safetensors under
`checkpoints/logic-lora/merged`. **Check the base model's licence allows commercial use
before serving it.**

## 4. The evaluation gate

```bash
.venv/bin/python evaluate.py --own checkpoints/logic-nano-lit
.venv/bin/python evaluate.py --endpoint https://<host>/v1 --model <id> --key <key>
```

Every 10th Q&A pair is held out (never used by `finetune_lora.py`). The **fact score**
checks whether each answer contains the right prices, page links and product names
(or, for concept questions, the key terms). Run it against the current Logic engine and
against our model. Measured 23 Dec 2026: the 92-second nano model scores **0.047** — a
model that small is a working proof of the pipeline, not yet an assistant.

## 5. Serve it inside Logic Super Intelligence

Logic already knows how to use LIT's own model. Host the model on any OpenAI-compatible
server (for example vLLM, `vllm serve checkpoints/logic-lora/merged`), then set in Vercel:

| Variable | Meaning |
|---|---|
| `LOGIC_OWN_MODEL_BASE_URL` | `https://…/v1` (https only) |
| `LOGIC_OWN_MODEL_API_KEY` | key for that server |
| `LOGIC_OWN_MODEL_MODEL` | model id on that server |
| `LOGIC_OWN_MODEL_PRIMARY` | `1` only after it beats the current engine on `evaluate.py` |

Without `PRIMARY=1` the model is a fallback: Logic uses it when the main engine is down.
A second outside provider can also be added as a fallback with `LOGIC_FALLBACK_BASE_URL`,
`LOGIC_FALLBACK_API_KEY` and `LOGIC_FALLBACK_MODEL`. Routing code:
`src/lib/logic/upstreams.ts`.

## Honest limits

- A from-scratch model only replaces the current engine once `evaluate.py` shows it is at
  least as good. Until then, the public names (Logic Swift / Core / Prism / Forge / Apex)
  keep running on the current engine, and the docs say so plainly.
- Training a model that matches today's large assistants needs far more data and compute
  than free GPUs give; the kit scales up when LIT has that budget.
- Only train on data LIT owns or has the right to use.

## Tests

```bash
.venv/bin/python -m pytest -q tests     # tokenizer, neuron, causality, learning, batching, eval scoring
.venv/bin/ruff check . --exclude .venv
```
