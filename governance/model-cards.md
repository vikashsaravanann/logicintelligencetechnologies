# Open-Weight, Embedding & Speech Model Cards (`governance/model-cards.md`)

All open-weight, embedding, and speech models used or evaluated by Logic Intelligence Technologies must adhere to the following hygiene rules:
1. **Pinned IDs & Weights Only:** Pin exact model IDs / versions in `src/config/model-registry.ts`. Never deploy unpinned floating model aliases without running `eval-rag-golden.mjs` & `logic-scenarios.test.ts`.
2. **Safetensors Only (No Arbitrary Pickle Execution):** Self-hosted/local weights **MUST** use `.safetensors` serialization. Unsafe PyTorch `.bin`/`.pkl` weights and unreviewed `trust_remote_code=True` are forbidden.
3. **Build-Time Caching:** Never download model weights on live HTTP request threads or host client workloads on free sleeping Hugging Face Spaces.

---

## Active Pinned Models

| Component | Model ID / Pin | Format / Transport | Commercial License | Languages | Known Limitations & Benchmark Protocol |
|---|---|---|---|---|---|
| **Logic Opus 0.1** | `openai/gpt-oss-20b` (fallback `qwen/qwen3.6-27b`, `openai/gpt-oss-120b`) | Groq Inference API | Apache 2.0 (per model family) | EN, basic TA/Tanglish | Fast general tier; never use for ungrounded policy numbers without RAG constraints. |
| **Logic Cadence 0.1** | `openai/gpt-oss-120b` (fallback `qwen/qwen3.6-27b`, `openai/gpt-oss-20b`) | Groq Inference API | Apache 2.0 (per model family) | EN, TA, Tanglish | Balanced reasoning + bilingual Tamil/Tanglish; confirm entities back in EN during Voice. |
| **Logic Symphony 0.1** | `qwen/qwen3.8-27b` (fallback `openai/gpt-oss-120b`, `qwen/qwen3.6-27b`) | Groq Inference API | Qwen Commercial License | EN, TA, Tanglish, Code | Deep research & vision-capable (`qwen3.8-27b`). Bounded step & output token caps apply. |
| **Neural Read-Aloud TTS** | `canopylabs/orpheus-v1-english` (`voice: "hannah"`) | Groq Audio Speech API (`audio/wav`) | Apache 2.0 | English (EN) | Tamil script (`[\u0B80-\u0BFF]`) automatically routes to Web Speech Tamil voice fallback; 720-char chunking required for zero-gap synthesis. |
| **Dense Retrieval Embedding** | `Xenova/nomic-embed-text-v1.5` (`768-d`, `quantized: true`) | Local ONNX / Transformers (`safetensors`/ONNX) | Apache 2.0 | EN + transliterated terms | Combined with Postgres FTS via RRF (`k=60`) so exact Indian GSTIN/UDYAM/₹ codes never drop. |

## Speech (STT/TTS) Benchmark Protocol (Logic Voice & `/logic`)
- Candidate open-weight speech models must be benchmarked offline on **30–50 realistic noisy & accented English + Tamil/Tanglish audio clips** measuring Word Error Rate (WER), TTFT latency, and critical entity fidelity (names, dates, rupee/dollar amounts, emails) prior to production switchover.
- **Query-Only Linear Embedding Adapter Roadmap:** If `Recall@50` fails consistently on domain-specific Tamil/Tanglish technical queries after table-aware chunking + RRF + reranking, train a reversible identity-initialized linear projection (`d=768 -> 768`) offline on vetted `(anchor, positive)` + false-negative-checked hard negatives, strictly pinned alongside `nomic-embed-text-v1.5`.
