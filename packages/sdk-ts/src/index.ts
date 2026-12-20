export type LogicModelSlug = "logic-swift-1.0" | "logic-core-1.0" | "logic-prism-1.0" | "logic-forge-1.0" | "logic-apex-1.0" | string;

export type LogicMessageRole = "user" | "assistant";

export type LogicMessageInput = {
  role: LogicMessageRole;
  content:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
        | { type: "file"; filename: string; file_data: string }
      >;
};

export type CreateMessageParams = {
  model?: LogicModelSlug;
  system?: string;
  max_tokens?: number;
  web_search?: boolean;
  messages: LogicMessageInput[];
};

export type LogicMessageResponse = {
  id: string;
  type: "message";
  role: "assistant";
  model: string;
  content: Array<{ type: "text"; text: string }>;
  stop_reason: string;
  usage: { input_tokens: number; output_tokens: number };
  sources?: Array<{ title: string; url: string; source: string }>;
};

export class LogicApiError extends Error {
  status: number;
  type: string;
  constructor(status: number, type: string, message: string) {
    super(message);
    this.name = "LogicApiError";
    this.status = status;
    this.type = type;
  }
}

export class LogicClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: { apiKey?: string; baseUrl?: string } = {}) {
    const key = options.apiKey ?? (typeof process !== "undefined" ? process.env.LOGIC_API_KEY : undefined);
    if (!key) {
      throw new Error("Missing API key. Pass `{ apiKey }` or set LOGIC_API_KEY.");
    }
    this.apiKey = key.trim();
    this.baseUrl = (options.baseUrl ?? "https://www.logicintelligencetechnologies.in").replace(/\/+$/, "");
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${this.apiKey}`);
    if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const res = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    const json = (await res.json().catch(() => null)) as
      | { error?: { type?: string; message?: string } }
      | T
      | null;

    if (!res.ok) {
      const errObj = (json as { error?: { type?: string; message?: string } } | null)?.error;
      throw new LogicApiError(res.status, errObj?.type ?? "api_error", errObj?.message ?? `HTTP ${res.status}`);
    }
    return json as T;
  }

  messages = {
    create: (params: CreateMessageParams) =>
      this.request<LogicMessageResponse>("/api/v1/messages", {
        method: "POST",
        body: JSON.stringify({ model: "logic-swift-1.0", ...params, stream: false }),
      }),

    stream: async function* (
      this: LogicClient,
      params: CreateMessageParams,
    ): AsyncGenerator<{ event: string; data: Record<string, unknown> }> {
      const res = await fetch(`${this.baseUrl}/api/v1/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ model: "logic-swift-1.0", ...params, stream: true }),
      });

      if (!res.ok || !res.body) {
        const text = await res.text();
        throw new LogicApiError(res.status, "api_error", text || `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n\n")) !== -1) {
          const frame = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          let event = "message";
          let dataRaw = "";
          for (const line of frame.split(/\r?\n/)) {
            if (line.startsWith("event:")) event = line.slice(6).trim();
            else if (line.startsWith("data:")) dataRaw += line.slice(5).trim();
          }
          if (dataRaw) {
            try {
              yield { event, data: JSON.parse(dataRaw) as Record<string, unknown> };
            } catch {
              /* skip malformed event frame */
            }
          }
        }
      }
    }.bind(this),

    countTokens: (params: Omit<CreateMessageParams, "max_tokens" | "web_search">) =>
      this.request<{ model: string; input_tokens: number }>("/api/v1/messages/count_tokens", {
        method: "POST",
        body: JSON.stringify(params),
      }),
  };

  models = {
    list: () => this.request<{ object: "list"; data: Array<Record<string, unknown>> }>("/api/v1/models"),
    retrieve: (id: string) => this.request<Record<string, unknown>>(`/api/v1/models?id=${encodeURIComponent(id)}`),
  };

  files = {
    list: () => this.request<{ object: "list"; data: Array<Record<string, unknown>> }>("/api/v1/files"),
    upload: (file: File | Blob, filename = "upload.txt") => {
      const fd = new FormData();
      fd.append("file", file, filename);
      return this.request<Record<string, unknown>>("/api/v1/files", { method: "POST", body: fd });
    },
    retrieve: (id: string) => this.request<Record<string, unknown>>(`/api/v1/files/${encodeURIComponent(id)}`),
    delete: (id: string) =>
      this.request<{ id: string; deleted: boolean }>(`/api/v1/files/${encodeURIComponent(id)}`, { method: "DELETE" }),
  };

  sessions = {
    list: () => this.request<{ object: "list"; data: Array<Record<string, unknown>> }>("/api/v1/sessions"),
    create: (title?: string) =>
      this.request<Record<string, unknown>>("/api/v1/sessions", {
        method: "POST",
        body: JSON.stringify({ title: title ?? "SDK Session" }),
      }),
    retrieve: (id: string) => this.request<Record<string, unknown>>(`/api/v1/sessions/${encodeURIComponent(id)}`),
    delete: (id: string) =>
      this.request<{ id: string; deleted: boolean }>(`/api/v1/sessions/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  };
}
