import "server-only";

/**
 * Live web search for Logic Super Intelligence, through Groq's compound system
 * (groq/compound-mini has web search built in). Used only for questions about
 * things that change over time; the result is passed to the main model as
 * "LIVE WEB RESULTS", so replies keep the normal style and streaming.
 */

const LIVE_HINT =
  /\b(today'?s? news|latest|news|headline|breaking|current(ly)?|right now|this (week|month|year)|live|score|match|weather|forecast|temperature|rain|stock|share price|sensex|nifty|gold rate|petrol|diesel|exchange rate|usd to inr|inr to usd|bitcoin|crypto|election|result|released?|launch(ed)?|trending|who won|price of|update[sd]?)\b/i;

const COMPANY_TOPIC = /\b(lit|logic intelligence|logic voice|groundline|campus drivers|health care platform|csc circle|your (service|price|plan)s?|consultation|quotation|invoice|ticket|my (project|booking|payment|order))\b/i;

const CALC_HINT = /\b(calculate|calculation|compute|emi|compound interest|simple interest|loan of|percentage of|convert \d|how many (days|weeks|months) (between|until)|run (this|the) (code|python|script)|execute (this|the) code)\b/i;

/** "calc" for maths or code to run, "web" for fresh information, null for neither. */
export function toolNeed(question: string): "web" | "calc" | null {
  if (CALC_HINT.test(question)) return "calc";
  return needsLiveSearch(question) ? "web" : null;
}

/** True for questions that need fresh information from the web. */
export function needsLiveSearch(question: string): boolean {
  const q = question.trim();
  if (q.length < 6 || COMPANY_TOPIC.test(q)) return false;
  return LIVE_HINT.test(q);
}

/** Search the web and return a short summary with sources, or null if search is unavailable. */
export async function liveSearch(question: string, timeoutMs = 20_000, mode: "web" | "calc" = "web"): Promise<string | null> {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "groq/compound-mini",
        max_tokens: 700,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              mode === "calc"
                ? "Work this out exactly by running Python code. Give the final numbers, the formula used and a short step list, in under 180 words. Use Indian number formatting (₹, lakh/crore when natural)."
                : `Today is ${new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" })} (India). Search the web and give the key facts that answer the question in under 180 words, then a "Sources:" list of up to 4 URLs. Prefer Indian sources when the question is about India. Facts only, no opinions.`,
          },
          { role: "user", content: question.slice(0, 600) },
        ],
      }),
    });
    if (!res.ok) {
      console.warn("[logic-ai] live search failed", res.status);
      return null;
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = json.choices?.[0]?.message?.content?.trim();
    return text ? text.slice(0, 2200) : null;
  } catch (err) {
    console.warn("[logic-ai] live search error", (err as Error).name);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
