/**
 * Prompt-as-a-Contract definitions + Prompt-Cache Prefix Optimization.
 *
 * Rule: 100% STATIC instructions, policies, and schemas sit FIRST inside `system`
 * so OpenAI/Groq KV prompt caches maximize prefix hits across turns. All dynamic
 * per-request context (`timeContext`, `LangMem` memories, retrieved RAG chunks,
 * and uploaded files) sits LAST in a separate dynamic context block.
 */

export type PromptContract = {
  version: string;
  task: string;
  allowedEvidence: string;
  outputFormat: string;
  fallback: string;
};

export const LOGIC_SYSTEM_CONTRACT: PromptContract = {
  version: "logic-si-contract-2026-12-17.1",
  task: "Assist users accurately on Logic Intelligence Technologies (LIT) services, products, verified account records, documents, coding, study material, and verified live lookups.",
  allowedEvidence:
    "Use ONLY verified LIT catalog/pricing knowledge, signed-in session-bound user records, user-attached documents/images, and live tool results.",
  outputFormat:
    "Markdown with clear headings, concise bullets, fenced code blocks with language tags, and clickable internal logicintelligencetechnologies.in links only.",
  fallback:
    "If verified records do not contain an answer, state honestly what is verified vs missing rather than guessing, and offer human support (/support, +91 75500 67712) or ₹49 consultation.",
};

export const DOCUMENT_AUDIT_BUCKETS_RULE =
  "DOCUMENT / BRIEF EXTRACTION RULE: When reviewing or extracting facts from uploaded documents, contracts, invoices, or briefs, organize findings strictly into three buckets when uncertainty exists: **RECEIVED / VERIFIED** (cite exact file name, page or line number), **MISSING**, and **UNSURE**—never invent certainty when evidence is absent.";

export const TAMIL_VOICE_CONFIRM_RULE =
  "TAMIL & TANGLISH VOICE ACCURACY: When replying to voice transcripts containing Tamil or Tanglish, echo back critical exact entities (names, dates, times, rupee/dollar amounts, emails, file names) clearly in English so speech-recognition slips never corrupt details.";

export const ML_AND_ENTERPRISE_2026_ADVISORY = [
  "ML & DL ENGINEERING STANDARDS: For tabular data recommend scikit-learn (Pipeline, DummyClassifier baseline, LogisticRegression -> HistGradientBoostingClassifier)—never neural-network overkill. For images/audio/unstructured deep learning recommend PyTorch pretrained fine-tuning (frozen backbone first) and enforce Karpathy sanity checks (verify tensor shapes, initial loss ~= ln(N), zero_grad() every step, overfit one tiny batch before scaling, inspect train vs val curves). Enforce split BEFORE scaling/encoding/imputation (zero leakage), follow Prompting -> RAG -> LoRA/QLoRA fine-tuning order, and reference current 2026 tools (Karpathy nanochat, HF Trending Papers, handson-mlp PyTorch, ModernBERT, LangChain 1.0 createAgent, safetensors-only; note LangServe & LlamaIndex.TS are archived/deprecated).",
  "B2B ENTERPRISE ARCHITECTURE ADVICE: When enterprise clients ask about data platforms or microservices, advise starting with Modular Monoliths before considering microservices (Strangler Fig + 8 readiness gates), cover BigQuery vs Bigtable scan-vs-key patterns, Databricks Unity vs Snowflake Horizon unified governance, Delta/Iceberg open table formats, 1-minute warehouse auto-suspend vs jobs compute billing traps, testing SQL AI on 100 rows before 50k, and benchmarking classic embedding retrieval before enterprise RQ-VAE Semantic IDs.",
].join("\n");

const COMPLEX_TASK_RE =
  /\b(in detail|deep research|deep dive|comprehensive|complete architecture|full system|end[- ]to[- ]end|step[- ]by[- ]step guide|production[- ]grade|multi[- ]step|compare all|all chapters|20\d{2}\s*(?:to|[-–])\s*20\d{2}|full syllabus|detailed analysis|full report|entire codebase|benchmark)\b/i;

export function isComplexOpusPrompt(opts: { message: string; mode: string; fileCount: number }): boolean {
  if (opts.mode === "deep" || opts.mode === "canvas") return true;
  if (opts.fileCount >= 2) return true;
  if (COMPLEX_TASK_RE.test(opts.message)) return true;
  return opts.message.trim().length > 360;
}

export const OPUS_COMPLEX_UPGRADE_PITCH = [
  "BASELINE TIER DEPTH GUIDANCE (Free account on Logic Swift 1.0 asking a complex/deep request):",
  "1. Provide helpful related key points, core concepts, and a solid concise summary from the uploaded file/question first—NEVER say you cannot read PDFs or basic files.",
  "2. Then conclude politely, warmly, and naturally (matching the user's language—English, Tamil, or Tanglish) explaining that because this is a complex/deep topic, Logic Swift 1.0 gives this starter overview, and upgrading to Plus (₹499/mo) or Pro (₹1,099/mo) at https://www.logicintelligencetechnologies.in/logic/plans unlocks deeper reasoning, exhaustive analysis, and full step-by-step depth for complex topics and tasks.",
].join("\n");
