# LIT Training Kit: Logic models of our own

So that Logic Super Intelligence never depends on one outside AI provider, this kit lets
LIT build its own models, following the Creation Map in Logic's knowledge
(Admin › AI Lab):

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
| **Learn from feedback (KTO)** | The fine-tuned model, nudged towards replies people rated up | `finetune_feedback.py` | 1× Kaggle T4 |
| **Serve** | Either model behind an OpenAI-compatible URL; Logic uses it automatically | `serve/` + env vars | CPU server (4-bit) or GPU |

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
| `logic-30m` (`logic-micro`) | ~30M | ~0.6B tokens, about 2 h on one T4 |
| `logic-125m` (`logic-small`) | ~110M (GPT-2 small) | ~2.5B tokens, ~35 T4-hours ≈ one week of free Kaggle time |
| `logic-350m` (`logic-medium`) | ~350M (GPT-2 medium) | ~7B tokens, ~100 GPU-hours: rented GPU only |

Rule of thumb: about 20 training tokens per parameter; compute ≈ 6 × parameters × tokens.
LIT's own text is ~170k tokens, so anything above `logic-nano` needs a public corpus too.
Adding "100–200 neurons" changes little — the levers are layers, width, context, data and steps.

Public corpora need `pip install -e ".[public-data]"`.

## 3. Fine-tune Qwen3 on LIT data (LoRA) — the strongest "own model" path

```bash
.venv/bin/pip install -e ".[lora]"
.venv/bin/python finetune_lora.py                        # Qwen/Qwen3-4B (smarter), ~2–4 h on a T4
.venv/bin/python finetune_lora.py --base Qwen/Qwen3-1.7B # cheaper to serve on CPU
.venv/bin/python finetune_lora.py --merge                # also save the full merged model
```

Qwen3 0.6B–8B are Apache 2.0: commercial use and changes are allowed; keep the licence
notice. Only small adapter matrices are trained (Qwen3-0.6B: 10M of 606M parameters), so
the base keeps its general ability. Output: `checkpoints/logic-lora/adapter` (small; this is
what gets stored) and, with `--merge`, `checkpoints/logic-lora/merged`.

**You cannot download a model's training data.** Weights don't contain it. What you *can*
do is fine-tune the weights (above) or **distil**: a larger teacher writes answers and our
model learns them. The weekly job does that with the current engine's Apache-2.0 models
(gpt-oss) on LIT, AI and Tamil/Tanglish topics.

Smoke-tested 23 Dec 2026 on a Mac: Qwen3-0.6B LoRA (3 steps) and KTO (2 steps) both run
end to end and save adapters.

### Learn from thumbs up / down

```bash
.venv/bin/python finetune_feedback.py --adapter checkpoints/logic-lora/adapter
```

Uses `data/feedback.jsonl` (consented ratings and opted-in users only). Skips itself when
there are fewer than 50 rows.

### Free GPU: Kaggle, automatically

`.github/workflows/logic-gpu-finetune.yml` runs every Monday 06:30 IST: it uploads the data
as a **private** Kaggle dataset, runs a **private** Kaggle notebook on the free T4
(fine-tune + feedback), downloads the adapter and stores it in the private `logic-models`
bucket. It needs two GitHub secrets from kaggle.com → Settings → API → Create New Token:
`KAGGLE_USERNAME` and `KAGGLE_KEY`. Without them it skips quietly.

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

```bash
./export_gguf.sh checkpoints/logic-lora/merged Q4_K_M   # 4-bit file, ~2.5 GB for Qwen3-4B, ~1.1 GB for 1.7B
```

`serve/` is a ready Docker image (llama.cpp server, OpenAI-compatible `/v1`). Set
`MODEL_URL` (link to the `.gguf`) and `API_KEY`, deploy it on Render or any VPS, then in Vercel:

| Variable | Meaning |
|---|---|
| `LOGIC_OWN_MODEL_BASE_URL` | `https://<server>/v1` (https only) |
| `LOGIC_OWN_MODEL_API_KEY` | the server's `API_KEY` |
| `LOGIC_OWN_MODEL_MODEL` | `logic-own-1` |
| `LOGIC_OWN_MODEL_PRIMARY` | `1` only after it beats the current engine on `evaluate.py` |

Without `PRIMARY=1` the model is a fallback: Logic uses it when the main engine is down.
A second outside provider can also be a fallback via `LOGIC_FALLBACK_*`
(`src/lib/logic/upstreams.ts`).

Where to host (prices change; check before buying):

- **CPU, cheapest:** a 4-bit Qwen3-1.7B needs ~2 GB RAM; Qwen3-4B ~4 GB. Hetzner CAX31
  (8 ARM cores, 16 GB) about €21/month; Render 2 CPU / 4 GB about $85/month,
  4 CPU / 8 GB about $175/month. Expect a few to ~15 words per second: fine as a
  fallback or for short replies, slow for long answers.
- **GPU, fast:** RTX 4090 rentals from about $0.30–0.75/hour (Vast.ai, RunPod), or Indian
  providers such as E2E Networks (prices in ₹ plus 18% GST). Running one 24×7 costs
  roughly $220–540/month, so rent by the hour for training and use CPU for serving first.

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
