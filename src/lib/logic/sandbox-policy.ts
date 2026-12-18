/**
 * 7-Wall Sandbox Policy & Traceback Sanitizer for Logic Super Intelligence (`Task` & `Canvas`).
 * Enforces strict ephemeral isolation, zero secret exposure, resource/retry limits,
 * and PII/secret stripping before tracebacks ever reach LLM retries or UI.
 */

export const SANDBOX_7_WALLS = {
  filesRead: "task_uploaded_files_only" as const, // Never repo files, .env, or cross-user paths
  filesWritten: "ephemeral_task_tmp_only" as const,
  networkEgress: "off" as const, // Preinstalled analysis runtime; no outbound internet or github.com cloning
  secretsPresent: false as const, // Zero Supabase, Groq, Cashfree, or SMTP credentials
  maxCpuSeconds: 15,
  maxMemoryMb: 512,
  maxAutoFixRetries: 2,
  containerLifecycle: "ephemeral_per_task_no_docker_socket" as const,
} as const;

const SENSITIVE_ENV_OR_TOKEN_RE =
  /(?:SUPABASE_SERVICE_ROLE_KEY|GROQ_API_KEY|CASHFREE_SECRET_KEY|SMTP_PASSWORD|LOGIC_BYOK_KEY|lsi_live_[a-f0-9]{64}|lit_sk_[A-Za-z0-9]+|sk-[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{2,}\.[A-Za-z0-9_-]{2,})/g;

/** Scrub secrets, filesystem paths, and tokens from error traces before LLM retry or UI display. */
export function sanitizeTracebackForModel(rawError: string): string {
  return rawError
    .replace(SENSITIVE_ENV_OR_TOKEN_RE, "[REDACTED]")
    .replace(/\/(?:Users|home|var|etc|app)\/[^\s:]+/g, "[REDACTED_PATH]")
    .slice(0, 600);
}

/** Verify a requested file path cannot escape the current user's uploaded workspace scope. */
export function isAllowedSandboxInputPath(userId: string, storagePath: string): boolean {
  if (!userId || !storagePath) return false;
  if (storagePath.includes("..") || storagePath.startsWith("/") || /\.(env|pem|key|sh)$/i.test(storagePath)) {
    return false;
  }
  return storagePath.startsWith(`${userId}/`);
}
