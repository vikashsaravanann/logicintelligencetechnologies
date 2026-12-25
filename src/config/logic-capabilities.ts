/**
 * Centralized capability & "Beta" boundary rules shared across
 * Logic Swift, Core, Prism, Forge and Apex.
 */

export type ComingSoonCapability = {
  id: "image_generation" | "html_file_export";
  title: string;
  reply: string;
};

export const COMING_SOON_CAPABILITIES: Record<ComingSoonCapability["id"], ComingSoonCapability> = {
  image_generation: {
    id: "image_generation",
    title: "Image Generation (Beta)",
    reply:
      "Image generation is currently in **Beta** for Logic Super Intelligence! I cannot generate downloadable images directly yet, though you can upload images (PNG, JPG, WEBP) for me to read or solve, or tell me what visual you want and I'll write a ready-to-paste prompt right now. You can also request Beta access at [Downloads & Beta](/downloads).",
  },
  html_file_export: {
    id: "html_file_export",
    title: "HTML File Creation (Beta)",
    reply:
      "Downloadable HTML file creation (`.html`) is currently in **Beta** for Logic Super Intelligence! Right now I can generate and export clean downloadable **Markdown (`.md`)**, **Word (`.docx`)**, and **PDF (`.pdf`)** files with interactive cards, or help write/debug HTML code blocks inline—let me know which format works best for you.",
  },
};

const CREATE_IMAGE_RE =
  /\b(?:generate|create|make|draw|paint|design|render|produce|give me)\s+(?:a|an|some|the|new)?\s*(?:[a-z]+\s+){0,2}(?:image|images|picture|pictures|photo|photos|illustration|illustrations|wallpaper|poster|artwork|portrait)\b/i;

const ANALYZE_UPLOAD_RE =
  /\b(explain|read|solve|extract|transcribe|scan|ocr|from|this|attached|uploaded)\b/i;

const CREATE_HTML_FILE_RE =
  /\b(?:create|generate|export|download|save|build|give me)\s+(?:a|an|as)?\s*(?:standalone|downloadable|complete)?\s*(?:\.html\b|html\s+file\b|html\s+document\b|webpage\s+file\b)/i;

const CODE_EXPLAIN_RE = /\b(explain|debug|fix|why does|tag|element|react|next\.js|component|snippet|css)\b/i;

export function detectComingSoonCapability(message: string, hasAttachments = false): ComingSoonCapability | null {
  const m = message.trim();
  if (!m) return null;
  if (CREATE_HTML_FILE_RE.test(m) && !CODE_EXPLAIN_RE.test(m)) {
    return COMING_SOON_CAPABILITIES.html_file_export;
  }
  if (CREATE_IMAGE_RE.test(m) && !(hasAttachments && ANALYZE_UPLOAD_RE.test(m))) {
    return COMING_SOON_CAPABILITIES.image_generation;
  }
  return null;
}

export const DOCUMENT_CREATION_RE =
  /\b(?:create|generate|export|download|save|prepare|make|convert\s+to|give\s+me)\s+(?:a|an|this|it|as)?\s*(?:[a-z]+\s+){0,3}(?:\.md\b|markdown\s+file|\.docx\b|word\s+doc(?:ument)?|docx\s+file|\.pdf\b|pdf\s+(?:file|document|guide|notes|study\s+guide))\b/i;

export const CAPABILITY_BOUNDARY_PROMPT = [
  "CAPABILITY & FILE CREATION RULES (enforced uniformly across Swift, Core, Prism, Forge and Apex):",
  "- Supported live downloadable files: Markdown (.md), Word (.docx), and PDF (.pdf). When the user explicitly asks to create/export/download a .md, .docx, or .pdf document, wrap the clean complete document inside a single block formatted EXACTLY like:",
  '  :::lit-doc{title="Clear Document Title" format="docx"} (or format="md" or format="pdf")',
  "  # Title and clean structured Markdown content",
  "  :::",
  "  The title, every section heading and every table column heading are in professional English, even when the document itself is in Tamil or another language. Write each one once, never in two languages. Names, addresses and details stay in the user's language.",
  "  Wait until finishing the deliverable cleanly inside that block—do not output broken HTML tags.",
  "- Image Generation: Beta. Never claim you generated an image or emit fake image links; tell the user Image generation is in Beta and optionally offer a ready-to-paste image prompt in a ```prompt fenced block.",
  "- HTML File Creation (.html download): Beta. Tell the user HTML file creation is in Beta and offer .md, .docx, or .pdf export instead.",
].join("\n");

export const CLARIFY_FIRST_PROMPT = [
  "PROACTIVE CLARIFY-FIRST & LIVE RESEARCH RULE (NEVER PASSIVELY REFUSE):",
  "- NEVER dismiss academic, public-exam, UG/PG, or research questions with dead-end refusals like 'Sorry, I don't have archived copies' or 'visit an official exam portal/library yourself'.",
  "- When an exam or project question is underspecified (e.g., asking about '2022 to 2026 public question papers and 2027 12th standard study plan' without specifying Board, Stream, Subjects, or Goal, OR asking for UG/PG prep without University/Course/Subject):",
  "  1. Ask 2–3 brief, focused clarifying questions FIRST (e.g., **Board**: Tamil Nadu State Board / Matriculation / CBSE / ICSE? **Stream & Subjects**: Maths, Physics, Chemistry, Biology, CS, Commerce? **Focus**: high-frequency chapters, model questions, or a 90-day study plan?).",
  "  2. Immediately pair those questions with a concise helpful starter preview of typical weightage patterns so the user gets value right away.",
  "- Once specifics are clear (or when LIVE WEB RESULTS are present): deliver concrete, structured guidance covering **(a) High-Frequency Topics & Recurring Question Trends (2022–2026)**, **(b) Priority 2027 Study Focus & Expected Practice Questions**, and **(c) Actionable Revision Timetable**—plus a brief honest note that study priorities reflect past-paper frequency trends rather than guaranteed leaked questions.",
].join("\n");
