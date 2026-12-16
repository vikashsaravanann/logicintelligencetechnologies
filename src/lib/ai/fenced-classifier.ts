/**
 * Fenced Enum Classifier (`Zod` structured output + explicit token length guard).
 * Never lets a chat LLM invent unknown categories or silently truncate long tickets/emails.
 */
import { z } from "zod";

export const SUPPORT_CATEGORIES = [
  "billing_invoice",
  "consultation_booking",
  "technical_support",
  "quotation_scope",
  "partnership_csc",
  "security_or_legal",
  "human_escalation",
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const FencedClassificationSchema = z.object({
  category: z.enum(SUPPORT_CATEGORIES),
  confidence: z.number().min(0).max(1),
  rationale: z.string().min(3).max(240),
  requiresHumanHandoff: z.boolean(),
});

export type FencedClassification = z.infer<typeof FencedClassificationSchema>;

const MAX_CLASSIFIER_CHARS = 6000;

/** Guard against silent truncation: splits oversized input cleanly preserving head + tail signals. */
export function prepareClassifierInput(raw: string): { text: string; truncated: boolean; originalLength: number } {
  const clean = raw.replace(/\s+/g, " ").trim();
  if (clean.length <= MAX_CLASSIFIER_CHARS) {
    return { text: clean, truncated: false, originalLength: clean.length };
  }
  const head = clean.slice(0, 3600);
  const tail = clean.slice(-2200);
  return {
    text: `${head}\n[...MIDDLE OMITTED EXPLICITLY (${clean.length} total chars)...]\n${tail}`,
    truncated: true,
    originalLength: clean.length,
  };
}

/** Deterministic keyword fallback + Zod validation gate routing low confidence to human review. */
export function classifySupportDeterministic(rawInput: string): FencedClassification {
  const prepared = prepareClassifierInput(rawInput);
  const q = prepared.text.toLowerCase();

  let candidate: {
    category: SupportCategory;
    confidence: number;
    rationale: string;
    requiresHumanHandoff: boolean;
  } = {
    category: "human_escalation",
    confidence: 0.48,
    rationale: "No high-confidence pattern matched; route to human review queue.",
    requiresHumanHandoff: true,
  };

  if (/\b(lawsuit|legal|gdpr|dpdp|breach|refund dispute|fraud|speak to a human|manager)\b/i.test(q)) {
    candidate = {
      category: "security_or_legal",
      confidence: 0.94,
      rationale: "Legal, refund dispute, security, or explicit human escalation detected.",
      requiresHumanHandoff: true,
    };
  } else if (/\b(csc|4\.0%|499|partner agreement)\b/i.test(q)) {
    candidate = {
      category: "partnership_csc",
      confidence: 0.91,
      rationale: "CSC Circle partner commercial inquiry.",
      requiresHumanHandoff: false,
    };
  } else if (/\b(invoice|gst|paise|cashfree|payment failed|receipt|billing)\b/i.test(q)) {
    candidate = {
      category: "billing_invoice",
      confidence: 0.9,
      rationale: "Payment, Cashfree, invoice, or GST billing question.",
      requiresHumanHandoff: false,
    };
  } else if (/\b(₹49|consultation|slot|appointment|reschedule)\b/i.test(q)) {
    candidate = {
      category: "consultation_booking",
      confidence: 0.89,
      rationale: "Paid ₹49 consultation scheduling request.",
      requiresHumanHandoff: false,
    };
  } else if (/\b(quote|quotation|estimate|scope|timeline|package)\b/i.test(q)) {
    candidate = {
      category: "quotation_scope",
      confidence: 0.87,
      rationale: "Project scope or quotation pricing request.",
      requiresHumanHandoff: false,
    };
  } else if (/\b(error|bug|500|broken|not loading|otp|login)\b/i.test(q)) {
    candidate = {
      category: "technical_support",
      confidence: 0.86,
      rationale: "Technical bug, OTP, or login diagnostic request.",
      requiresHumanHandoff: false,
    };
  }

  const parsed = FencedClassificationSchema.safeParse(candidate);
  if (!parsed.success || candidate.confidence < 0.6) {
    return {
      category: "human_escalation",
      confidence: candidate.confidence,
      rationale: "Routed cleanly to human review queue under low-confidence fence.",
      requiresHumanHandoff: true,
    };
  }
  return parsed.data;
}
