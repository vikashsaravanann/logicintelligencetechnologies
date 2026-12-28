#!/usr/bin/env node
// Fails CI if banned wording reaches public-facing code (marketing pages,
// components, config, data, SEO/LLM output). Job titles such as
// "Solutions Architect" and negated phrases ("no free trials") are allowed.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["src/app/docs", "src/app/client", "src/app/console", "src/app/client/projects", "src/app/(marketing)", "src/app/groundline", "src/app/logicvoice", "src/app/logic", "src/features/groundline", "src/features/logic-voice", "src/components", "src/config", "src/data", "src/lib/seo", "src/lib/ai"];
const RULES = [
  { re: /\bPvt\.?\s*Ltd\b|Private Limited/i, why: "company is never 'Pvt Ltd' / 'Private Limited'" },
  { re: /voice ?shield|voice-shield/i, why: "VoiceShield is not on the company website" },
  { re: /hackathon|cerebral valley|indie developer|meta global ai/i, why: "Groundline is a LIT product, not a hackathon entry" },
  { re: /LIT Smart Hospital|Smart Hospital Systems/i, why: "product is 'Health Care'" },
  { re: /github\.com\//i, why: "no GitHub links on the public site" },
  { re: /\bfree (trial|demo)s?\b/i, why: "no free trials or demos", skipIf: /\b(no|not|never|without)\b/i, skipFiles: /jobsRolesData|golden-set/ },
  { re: /Leadership Jobs/, why: "page is called 'Careers'" },
  // The inference provider and its raw model ids stay backend-only. Users' own (BYOK) keys may still name providers.
  { re: /\bgroq\b|gpt-oss|qwen\/|whisper-large/i, why: "never show the upstream AI provider or engine id", onlyRoots: /^src\/app\/(\(marketing\)|docs|console|logic|groundline|logicvoice)|^src\/components|^src\/features/, skipIf: /^\s*(\/\/|\*|\/\*)|own (API )?key|provider:|ProviderId|"groq"|'groq'/i },
];
const ALLOW_LINE = /Solutions Architect|check-brand-words/;

const files = [];
const walk = (d) => {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|mdx?|json)$/.test(name)) files.push(p);
  }
};
ROOTS.forEach((r) => { try { walk(r); } catch { /* root may not exist */ } });

const hits = [];
for (const f of files) {
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    if (ALLOW_LINE.test(line)) return;
    for (const { re, why, skipIf, skipFiles, onlyRoots } of RULES) {
      if (skipFiles?.test(f) || skipIf?.test(line)) continue;
      if (onlyRoots && !onlyRoots.test(f)) continue;
      if (re.test(line)) hits.push(`${f}:${i + 1}  ${why}\n    ${line.trim().slice(0, 140)}`);
    }
  });
}
if (hits.length) {
  console.error(`Brand wording check failed (${hits.length}):\n` + hits.join("\n"));
  process.exit(1);
}
console.log(`Brand wording check passed (${files.length} files).`);
