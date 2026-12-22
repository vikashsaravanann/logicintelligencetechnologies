/**
 * Writes LIT's own published content as training data for the training kit:
 *   training/data/lit_corpus.txt          plain text for pre-training
 *   training/data/lit_instructions.jsonl  question/answer pairs for LoRA and evaluation
 * Only public website facts and the founder's knowledge notes are used: no
 * client data, no leads, no portal content.   Run: npm run training:corpus
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LLMS_DOCS, buildLlmsDoc, QUICK_ANSWERS } from "../src/lib/seo/llms";
import { SERVICE_STARTER_PLANS, PACKAGE_PLANS, formatPaise } from "../src/config/catalog";
import { SHARED_KNOWLEDGE } from "../src/data/logic-shared-knowledge";

const EOT = "<|endoftext|>";
const out = "training/data";
mkdirSync(out, { recursive: true });

const docs = LLMS_DOCS.map((d) => buildLlmsDoc(d));
const notes = SHARED_KNOWLEDGE.map((s) => `# ${s.title}\n\n${s.text}`);

type QA = { question: string; answer: string; source: string };
const qa: QA[] = QUICK_ANSWERS.map(({ q, a }) => ({ question: q, answer: a, source: "faq" }));
for (const p of [...SERVICE_STARTER_PLANS, ...PACKAGE_PLANS]) {
  const price = `${formatPaise(p.startingPricePaise)}${p.unit === "month" ? " per month" : ""}`;
  const scope = p.baselineScope.join(", ");
  qa.push({ question: `How much does ${p.name} cost at LIT?`, answer: `${p.name} at Logic Intelligence Technologies starts from ${price}. The starting scope includes: ${scope}. See /services/${p.slug} for details.`, source: "catalog" });
  qa.push({ question: `What is included in LIT's ${p.name}?`, answer: `The starting ${p.name} plan (${price}) includes ${scope}.`, source: "catalog" });
}
for (const s of SHARED_KNOWLEDGE) {
  const first = s.text.split(/\n\s*\n/).find((p) => p.trim().length > 80);
  if (first) qa.push({ question: `Explain: ${s.title}`, answer: first.trim().slice(0, 1200), source: "knowledge" });
}

// Auto-learning: consented, redacted chats and teacher answers downloaded by the
// weekly job into training/data/learned.jsonl (never committed).
const learnedPath = `${out}/learned.jsonl`;
let learned = 0;
if (existsSync(learnedPath)) {
  for (const line of readFileSync(learnedPath, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line) as { question?: string; answer?: string; source?: string };
      if (r.question && r.answer) {
        qa.push({ question: r.question, answer: r.answer, source: `learned:${r.source ?? "unknown"}` });
        learned++;
      }
    } catch {
      /* skip a bad line */
    }
  }
}

// Chat-formatted copies teach the from-scratch model the <|user|>/<|assistant|> turn shape.
const chat = qa.map((r) => `<|user|>${r.question}<|assistant|>${r.answer}${EOT}`);
writeFileSync(`${out}/lit_corpus.txt`, [...docs, ...notes, ...chat].join(`\n${EOT}\n`));
writeFileSync(`${out}/lit_instructions.jsonl`, qa.map((r) => JSON.stringify(r)).join("\n") + "\n");
console.log(`${docs.length} website docs, ${notes.length} knowledge notes, ${qa.length} Q&A pairs (${learned} learned)`);
