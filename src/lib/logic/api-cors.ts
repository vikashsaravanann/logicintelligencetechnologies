const FIRST_PARTY_ORIGINS = [
  "https://logicintelligencetechnologies.in",
  "https://www.logicintelligencetechnologies.in",
  "https://api.logicintelligencetechnologies.in",
  "https://console.logicintelligencetechnologies.in",
  "https://docs.logicintelligencetechnologies.in",
  "https://ai.logicintelligencetechnologies.in",
  "https://logic.logicintelligencetechnologies.in",
  "https://logicvoice.logicintelligencetechnologies.in",
  "https://status.logicintelligencetechnologies.in",
  "https://groundline.logicintelligencetechnologies.in",
] as const;

type ApiCorsEnvironment = {
  deploymentUrl?: string | null;
  isDevelopment?: boolean;
};

export function apiCorsHeaders(
  origin: string | null,
  methods: readonly string[],
  environment: ApiCorsEnvironment = {
    deploymentUrl: process.env.VERCEL_URL,
    isDevelopment: process.env.NODE_ENV !== "production",
  },
): Record<string, string> {
  const allowedOrigins = new Set<string>(FIRST_PARTY_ORIGINS);
  if (environment.deploymentUrl) allowedOrigins.add(`https://${environment.deploymentUrl}`);
  if (environment.isDevelopment) {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://127.0.0.1:3000");
  }

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": methods.join(", "),
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
  if (origin && allowedOrigins.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

export function apiCorsOptions(request: Request, methods: readonly string[]): Response {
  return new Response(null, {
    status: 204,
    headers: apiCorsHeaders(request.headers.get("origin"), methods),
  });
}

export function withApiCors(
  request: Request,
  response: Response,
  methods: readonly string[],
): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(apiCorsHeaders(request.headers.get("origin"), methods))) {
    if (name.toLowerCase() === "vary" && headers.has("Vary")) {
      const existing = headers.get("Vary") ?? "";
      if (!existing.split(",").some((item) => item.trim().toLowerCase() === "origin")) {
        headers.set("Vary", `${existing}, Origin`);
      }
    } else {
      headers.set(name, value);
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
