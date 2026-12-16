export class LogicApiError extends Error {
    status;
    type;
    constructor(status, type, message) {
        super(message);
        this.name = "LogicApiError";
        this.status = status;
        this.type = type;
    }
}
export class LogicClient {
    apiKey;
    baseUrl;
    constructor(options = {}) {
        const key = options.apiKey ?? (typeof process !== "undefined" ? process.env.LOGIC_API_KEY : undefined);
        if (!key) {
            throw new Error("Missing API key. Pass `{ apiKey }` or set LOGIC_API_KEY.");
        }
        this.apiKey = key.trim();
        this.baseUrl = (options.baseUrl ?? "https://www.logicintelligencetechnologies.in").replace(/\/+$/, "");
    }
    async request(path, init = {}) {
        const headers = new Headers(init.headers);
        headers.set("Authorization", `Bearer ${this.apiKey}`);
        if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
            headers.set("Content-Type", "application/json");
        }
        const res = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
        const json = (await res.json().catch(() => null));
        if (!res.ok) {
            const errObj = json?.error;
            throw new LogicApiError(res.status, errObj?.type ?? "api_error", errObj?.message ?? `HTTP ${res.status}`);
        }
        return json;
    }
    messages = {
        create: (params) => this.request("/api/v1/messages", {
            method: "POST",
            body: JSON.stringify({ model: "logic-opus-0.1", ...params, stream: false }),
        }),
        stream: async function* (params) {
            const res = await fetch(`${this.baseUrl}/api/v1/messages`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${this.apiKey}`,
                    "Content-Type": "application/json",
                    Accept: "text/event-stream",
                },
                body: JSON.stringify({ model: "logic-opus-0.1", ...params, stream: true }),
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
                if (done)
                    break;
                buffer += decoder.decode(value, { stream: true });
                let idx;
                while ((idx = buffer.indexOf("\n\n")) !== -1) {
                    const frame = buffer.slice(0, idx);
                    buffer = buffer.slice(idx + 2);
                    let event = "message";
                    let dataRaw = "";
                    for (const line of frame.split(/\r?\n/)) {
                        if (line.startsWith("event:"))
                            event = line.slice(6).trim();
                        else if (line.startsWith("data:"))
                            dataRaw += line.slice(5).trim();
                    }
                    if (dataRaw) {
                        try {
                            yield { event, data: JSON.parse(dataRaw) };
                        }
                        catch {
                            /* skip malformed event frame */
                        }
                    }
                }
            }
        }.bind(this),
        countTokens: (params) => this.request("/api/v1/messages/count_tokens", {
            method: "POST",
            body: JSON.stringify(params),
        }),
    };
    models = {
        list: () => this.request("/api/v1/models"),
        retrieve: (id) => this.request(`/api/v1/models?id=${encodeURIComponent(id)}`),
    };
    files = {
        list: () => this.request("/api/v1/files"),
        upload: (file, filename = "upload.txt") => {
            const fd = new FormData();
            fd.append("file", file, filename);
            return this.request("/api/v1/files", { method: "POST", body: fd });
        },
        retrieve: (id) => this.request(`/api/v1/files/${encodeURIComponent(id)}`),
        delete: (id) => this.request(`/api/v1/files/${encodeURIComponent(id)}`, { method: "DELETE" }),
    };
    sessions = {
        list: () => this.request("/api/v1/sessions"),
        create: (title) => this.request("/api/v1/sessions", {
            method: "POST",
            body: JSON.stringify({ title: title ?? "SDK Session" }),
        }),
        retrieve: (id) => this.request(`/api/v1/sessions/${encodeURIComponent(id)}`),
        delete: (id) => this.request(`/api/v1/sessions/${encodeURIComponent(id)}`, {
            method: "DELETE",
        }),
    };
}
