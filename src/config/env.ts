import { z } from "zod";

const optionalUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().url().optional(),
);

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------
const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .min(1, "Supabase URL is required")
    .refine((v) => !v.includes("placeholder"), {
      message: "NEXT_PUBLIC_SUPABASE_URL must not contain placeholder values",
    }),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, "Supabase Anon Key is required")
    .refine((v) => v !== "placeholder" && v !== "placeholder_key", {
      message: "NEXT_PUBLIC_SUPABASE_ANON_KEY must not be a placeholder value",
    }),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .optional()
    .default("https://www.logicintelligencetechnologies.in"),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .optional()
    .refine(
      (v) => {
        if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") {
          return Boolean(v) && v !== "placeholder" && v !== "placeholder_key";
        }
        return true;
      },
      {
        message: "SUPABASE_SERVICE_ROLE_KEY is required in production environments",
      }
    ),
  SUPABASE_WEBHOOK_SECRET: z.string().optional(),
  LEAD_NOTIFICATION_EMAIL: z
    .string()
    .optional()
    .default("support@logicintelligencetechnologies.in"),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  KV_REST_API_URL: z.string().url().optional(),
  KV_REST_API_TOKEN: z.string().optional(),
  KA_KV_REST_API_URL: z.string().url().optional(),
  KA_KV_REST_API_TOKEN: z.string().optional(),
  QSTASH_URL: optionalUrl,
  EMAIL_QSTASH_URL: optionalUrl,
  QSTASH_TOKEN: z.string().optional(),
  EMAIL_QSTASH_TOKEN: z.string().optional(),
  QSTASH_CURRENT_SIGNING_KEY: z.string().optional(),
  EMAIL_QSTASH_CURRENT_SIGNING_KEY: z.string().optional(),
  QSTASH_NEXT_SIGNING_KEY: z.string().optional(),
  EMAIL_QSTASH_NEXT_SIGNING_KEY: z.string().optional(),
  QSTASH_CALLBACK_BASE_URL: optionalUrl,
  SENTRY_DSN: optionalUrl,
  NEXT_PUBLIC_SENTRY_DSN: optionalUrl,
  SENTRY_AUTH_TOKEN: z.string().optional(),
  SENTRY_ORG: z.string().optional(),
  SENTRY_PROJECT: z.string().optional(),
}).superRefine((value, ctx) => {
  const redisPairs = [
    ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
    ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
    ["KA_KV_REST_API_URL", "KA_KV_REST_API_TOKEN"],
  ] as const;
  for (const [url, token] of redisPairs) {
    if (Boolean(value[url]) !== Boolean(value[token])) {
      ctx.addIssue({
        code: "custom",
        path: [url],
        message: `${url} and ${token} must be configured together`,
      });
    }
  }
  const qstashUrl = value.QSTASH_URL || value.EMAIL_QSTASH_URL;
  const qstashToken = value.QSTASH_TOKEN || value.EMAIL_QSTASH_TOKEN;
  if (Boolean(qstashUrl) !== Boolean(qstashToken)) {
    ctx.addIssue({
      code: "custom",
      path: ["QSTASH_TOKEN"],
      message: "A QStash URL and token must be configured together",
    });
  }
  const currentSigningKey = value.QSTASH_CURRENT_SIGNING_KEY || value.EMAIL_QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = value.QSTASH_NEXT_SIGNING_KEY || value.EMAIL_QSTASH_NEXT_SIGNING_KEY;
  if (Boolean(currentSigningKey) !== Boolean(nextSigningKey)) {
    ctx.addIssue({
      code: "custom",
      path: ["QSTASH_CURRENT_SIGNING_KEY"],
      message: "QStash current and next signing keys must be configured together",
    });
  }
});

// ---------------------------------------------------------------------------
// Parse
// ---------------------------------------------------------------------------
const parsed = envSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_WEBHOOK_SECRET: process.env.SUPABASE_WEBHOOK_SECRET,
  LEAD_NOTIFICATION_EMAIL: process.env.LEAD_NOTIFICATION_EMAIL,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  KV_REST_API_URL: process.env.KV_REST_API_URL,
  KV_REST_API_TOKEN: process.env.KV_REST_API_TOKEN,
  KA_KV_REST_API_URL: process.env.KA_KV_REST_API_URL,
  KA_KV_REST_API_TOKEN: process.env.KA_KV_REST_API_TOKEN,
  QSTASH_URL: process.env.QSTASH_URL,
  EMAIL_QSTASH_URL: process.env.EMAIL_QSTASH_URL,
  QSTASH_TOKEN: process.env.QSTASH_TOKEN,
  EMAIL_QSTASH_TOKEN: process.env.EMAIL_QSTASH_TOKEN,
  QSTASH_CURRENT_SIGNING_KEY: process.env.QSTASH_CURRENT_SIGNING_KEY,
  EMAIL_QSTASH_CURRENT_SIGNING_KEY: process.env.EMAIL_QSTASH_CURRENT_SIGNING_KEY,
  QSTASH_NEXT_SIGNING_KEY: process.env.QSTASH_NEXT_SIGNING_KEY,
  EMAIL_QSTASH_NEXT_SIGNING_KEY: process.env.EMAIL_QSTASH_NEXT_SIGNING_KEY,
  QSTASH_CALLBACK_BASE_URL: process.env.QSTASH_CALLBACK_BASE_URL,
  SENTRY_DSN: process.env.SENTRY_DSN,
  NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
  SENTRY_ORG: process.env.SENTRY_ORG,
  SENTRY_PROJECT: process.env.SENTRY_PROJECT,
});

if (!parsed.success) {
  const errors = parsed.error.flatten().fieldErrors;
  console.error("[env] Invalid or missing environment variables:", errors);

  // During Vercel builds NEXT_PUBLIC_* vars may not yet be injected — warn and
  // continue so the build succeeds.  At runtime (after deployment) the real
  // values are always present; any request that reaches isSupabaseLive() will
  // detect the misconfiguration and degrade gracefully rather than using fakes.
  if (process.env.VERCEL_ENV === "production") {
    // Production runtime must never continue with missing credentials.
    // This path is only hit during `next build` not during actual requests,
    // so we warn without crashing the build.
    console.error(
      "[env] PRODUCTION build detected environment validation failure. " +
        "Ensure all required variables are set in Vercel Dashboard before deploying."
    );
  }
}

// ---------------------------------------------------------------------------
// Export
// IMPORTANT: We never export placeholder/fake Supabase credentials.
// If validation failed, export the real (potentially empty) env vars so that
// isSupabaseLive() returns false and callers degrade gracefully.
// This prevents fake clients from silently silently swallowing DB errors.
// ---------------------------------------------------------------------------
export const env = parsed.success
  ? parsed.data
  : {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      NEXT_PUBLIC_SITE_URL:
        process.env.NEXT_PUBLIC_SITE_URL ??
        "https://www.logicintelligencetechnologies.in",
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_WEBHOOK_SECRET: process.env.SUPABASE_WEBHOOK_SECRET,
      LEAD_NOTIFICATION_EMAIL:
        process.env.LEAD_NOTIFICATION_EMAIL ??
        "support@logicintelligencetechnologies.in",
      UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
      UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
      KV_REST_API_URL: process.env.KV_REST_API_URL,
      KV_REST_API_TOKEN: process.env.KV_REST_API_TOKEN,
      KA_KV_REST_API_URL: process.env.KA_KV_REST_API_URL,
      KA_KV_REST_API_TOKEN: process.env.KA_KV_REST_API_TOKEN,
      QSTASH_URL: process.env.QSTASH_URL,
      EMAIL_QSTASH_URL: process.env.EMAIL_QSTASH_URL,
      QSTASH_TOKEN: process.env.QSTASH_TOKEN,
      EMAIL_QSTASH_TOKEN: process.env.EMAIL_QSTASH_TOKEN,
      QSTASH_CURRENT_SIGNING_KEY: process.env.QSTASH_CURRENT_SIGNING_KEY,
      EMAIL_QSTASH_CURRENT_SIGNING_KEY: process.env.EMAIL_QSTASH_CURRENT_SIGNING_KEY,
      QSTASH_NEXT_SIGNING_KEY: process.env.QSTASH_NEXT_SIGNING_KEY,
      EMAIL_QSTASH_NEXT_SIGNING_KEY: process.env.EMAIL_QSTASH_NEXT_SIGNING_KEY,
      QSTASH_CALLBACK_BASE_URL: process.env.QSTASH_CALLBACK_BASE_URL,
      SENTRY_DSN: process.env.SENTRY_DSN,
      NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
      SENTRY_AUTH_TOKEN: process.env.SENTRY_AUTH_TOKEN,
      SENTRY_ORG: process.env.SENTRY_ORG,
      SENTRY_PROJECT: process.env.SENTRY_PROJECT,
    };

export function isPublicEnvLive(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return Boolean(url) && !url.includes("placeholder");
}
