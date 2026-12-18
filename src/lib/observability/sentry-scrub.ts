type EventShape = {
  request?: {
    url?: string;
    headers?: Record<string, unknown>;
    data?: unknown;
    query_string?: unknown;
    cookies?: unknown;
  };
  user?: Record<string, unknown>;
  tags?: Record<string, unknown>;
  extra?: Record<string, unknown>;
  contexts?: Record<string, unknown>;
  breadcrumbs?: Array<{ message?: string; data?: Record<string, unknown> }>;
  exception?: { values?: Array<{ type?: string; value?: string }> };
  message?: string;
  transaction?: string;
  fingerprint?: string[];
};

const SAFE_TAGS = new Set(["feature", "surface", "platform", "model", "route", "request_id", "plan_tier"]);
const SAFE_ID = /^[a-zA-Z0-9_-]{1,100}$/;

function routeForUrl(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const path = new URL(value, "https://local.invalid").pathname;
    return path
      .split("/")
      .map((part) =>
        part.length > 48 || /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(part) || /^\d{5,}$/.test(part)
          ? ":id"
          : part,
      )
      .join("/");
  } catch {
    return undefined;
  }
}

function featureForRoute(route: string): string {
  if (route.includes("/api/jobs/project-memory")) return "projects";
  if (route.includes("/api/jobs/limit-reset-notify")) return "notifications";
  if (route.includes("/api/jobs/email-outbox") || route.includes("/api/jobs/consultation-reminder")) return "email-outbox";
  if (route.includes("/api/jobs/scheduled-runner")) return "logic-chat";
  if (route.startsWith("/api/mcp")) return "mcp";
  if (route.startsWith("/api/v1")) return "cli-auth";
  if (route.includes("/api/auth/desktop")) return "desktop-oauth";
  if (route.includes("/api/webhooks/cashfree")) return "cashfree-webhook";
  if (route.includes("/api/cron/email-outbox")) return "email-outbox";
  if (route.startsWith("/api/logic/projects")) return "projects";
  if (route.startsWith("/api/logic/notifications")) return "notifications";
  if (route.startsWith("/api/logic")) return "logic-chat";
  if (route.startsWith("/api")) return "api";
  return "web";
}

function surfaceForRoute(route: string): string {
  if (route.startsWith("/api/mcp")) return "mcp";
  if (route.startsWith("/api/v1")) return "cli";
  return "web";
}

function platformFromUserAgent(value: unknown): string {
  const ua = typeof value === "string" ? value.toLowerCase() : "";
  if (ua.includes("capacitor") && ua.includes("android")) return "android-app";
  if (ua.includes("capacitor") && (ua.includes("iphone") || ua.includes("ipad"))) return "ios-app";
  if ((ua.includes("electron") || ua.includes("tauri")) && ua.includes("windows")) return "windows-exe";
  if ((ua.includes("electron") || ua.includes("tauri")) && (ua.includes("macintosh") || ua.includes("mac os"))) return "macos-dmg";
  if (ua.includes("electron") || ua.includes("tauri")) return "desktop";
  return "web";
}

export function scrubSentryEvent<T extends EventShape>(event: T): T {
  const request = event.request;
  const route = routeForUrl(request?.url) ?? routeForUrl(event.transaction) ?? "unknown";
  const userAgent = request?.headers?.["user-agent"];
  const requestId = request?.headers?.["x-request-id"];
  const requestData =
    request?.data && typeof request.data === "object"
      ? request.data as Record<string, unknown>
      : {};
  const model = requestData.modelId ?? requestData.model;
  const plan = requestData.plan_tier ?? requestData.plan;

  if (request) {
    request.url = route;
    request.headers = typeof requestId === "string" && SAFE_ID.test(requestId)
      ? { "x-request-id": requestId }
      : {};
    request.data = undefined;
    request.query_string = undefined;
    request.cookies = undefined;
  }

  const userId = event.user?.id;
  event.user = typeof userId === "string" && SAFE_ID.test(userId) ? { id: userId } : undefined;
  event.tags = Object.fromEntries(
    Object.entries(event.tags ?? {}).filter(
      ([key, value]) => SAFE_TAGS.has(key) && typeof value === "string" && SAFE_ID.test(value),
    ),
  );
  event.tags.feature ??= featureForRoute(route);
  event.tags.surface ??= surfaceForRoute(route);
  event.tags.route = route;
  event.tags.platform = platformFromUserAgent(userAgent);
  if (typeof requestId === "string" && SAFE_ID.test(requestId)) event.tags.request_id = requestId;
  if (
    typeof model === "string" &&
    ["opus", "cadence", "symphony", "logic-opus-0.1", "logic-cadence-0.1", "logic-symphony-0.1"].includes(model)
  ) {
    event.tags.model = model;
  }
  if (typeof plan === "string" && ["included", "plus", "pro", "max", "enterprise"].includes(plan)) {
    event.tags.plan_tier = plan;
  }

  event.message = undefined;
  event.transaction = route;
  event.fingerprint = undefined;
  event.extra = {};

  if (event.exception?.values) {
    event.exception.values = event.exception.values.map((exception) => ({
      ...exception,
      value: "[redacted]",
    }));
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map((crumb) => ({
      ...crumb,
      message: undefined,
      data: {},
    }));
  }
  if (event.contexts) {
    const safeContexts: Record<string, unknown> = {};
    for (const key of ["runtime", "browser", "os", "device"]) {
      const context = event.contexts[key];
      if (!context || typeof context !== "object") continue;
      const value = context as Record<string, unknown>;
      safeContexts[key] = Object.fromEntries(
        ["name", "version", "family", "arch", "build"].flatMap((field) =>
          typeof value[field] === "string" ? [[field, value[field]]] : [],
        ),
      );
    }
    event.contexts = safeContexts;
  }
  return event;
}
