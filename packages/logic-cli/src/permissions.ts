/**
 * Safety & Permission Harness for Logic CLI (`allow` / `ask` / `deny`).
 * Guarantees fail-closed secret protection and bounded retry safety.
 */

export type PermissionDecision = "allow" | "ask" | "deny";

export type PermissionEvaluation = {
  decision: PermissionDecision;
  reason: string;
};

const DENY_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  { re: /(?:^|\s)rm\s+-rf\s+(?:\/|~|\$HOME)(?:\s|$)/i, reason: "Destructive root/home deletion is blocked." },
  { re: /(?:^|\s)(?:sudo\s+)?mkfs\b/i, reason: "Filesystem formatting is blocked." },
  { re: /(?:~\/\.ssh|\/etc\/shadow|\/etc\/passwd|\.env(?:\.local|\.production)?\b)/i, reason: "Access to SSH keys or environment secrets is blocked." },
  { re: /\bcurl\b[^|]*\|\s*(?:bash|sh|zsh)\b/i, reason: "Piping untrusted remote scripts straight to a shell is blocked." },
];

const ASK_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  { re: /\bgit\s+push\s+(?:--force|-f)\b/i, reason: "Force push rewrites remote git history." },
  { re: /\bgit\s+reset\s+--hard\b/i, reason: "Hard reset discards uncommitted local work." },
  { re: /\b(?:npm\s+publish|docker\s+push|supabase\s+db\s+push|drop\s+table|truncate\s+table)\b/i, reason: "Remote deploy or schema-mutating action requires explicit confirmation." },
  { re: /\brm\s+-rf\b/i, reason: "Recursive deletion requires confirmation." },
];

export type HarnessMode = "default" | "plan" | "strict";

export function evaluateCommandPermission(
  commandOrAction: string,
  mode: HarnessMode = "default",
): PermissionEvaluation {
  const input = commandOrAction.trim();
  if (!input) return { decision: "deny", reason: "Empty action is not permitted." };

  for (const rule of DENY_PATTERNS) {
    if (rule.re.test(input)) {
      return { decision: "deny", reason: rule.reason };
    }
  }

  if (mode === "plan") {
    return { decision: "ask", reason: "Plan mode is active — mutations require approval." };
  }

  for (const rule of ASK_PATTERNS) {
    if (rule.re.test(input)) {
      return { decision: "ask", reason: rule.reason };
    }
  }

  if (mode === "strict") {
    return { decision: "ask", reason: "Strict mode asks before executing commands." };
  }

  return { decision: "allow", reason: "Safe workspace action." };
}

/**
 * Bounded 3-attempt verification helper preventing infinite repair loops.
 */
export async function runBoundedAttempts<T>(
  fn: (attempt: number) => Promise<T>,
  maxAttempts = 3,
): Promise<{ ok: true; value: T; attempts: number } | { ok: false; error: string; attempts: number }> {
  let lastError = "Unknown failure";
  const cap = Math.max(1, Math.min(3, maxAttempts));
  for (let i = 1; i <= cap; i++) {
    try {
      const value = await fn(i);
      return { ok: true, value, attempts: i };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }
  return { ok: false, error: lastError, attempts: cap };
}
