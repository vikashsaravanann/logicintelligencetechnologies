export type LogicModelSlug = "logic-opus-0.1" | "logic-cadence-0.1" | "logic-symphony-0.1" | string;
export type LogicMessageRole = "user" | "assistant";
export type LogicMessageInput = {
    role: LogicMessageRole;
    content: string | Array<{
        type: "text";
        text: string;
    } | {
        type: "image";
        source: {
            type: "base64";
            media_type: string;
            data: string;
        };
    } | {
        type: "file";
        filename: string;
        file_data: string;
    }>;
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
    content: Array<{
        type: "text";
        text: string;
    }>;
    stop_reason: string;
    usage: {
        input_tokens: number;
        output_tokens: number;
    };
    sources?: Array<{
        title: string;
        url: string;
        source: string;
    }>;
};
export declare class LogicApiError extends Error {
    status: number;
    type: string;
    constructor(status: number, type: string, message: string);
}
export declare class LogicClient {
    private readonly apiKey;
    private readonly baseUrl;
    constructor(options?: {
        apiKey?: string;
        baseUrl?: string;
    });
    private request;
    messages: {
        create: (params: CreateMessageParams) => Promise<LogicMessageResponse>;
        stream: (params: CreateMessageParams) => AsyncGenerator<{
            event: string;
            data: Record<string, unknown>;
        }, any, any>;
        countTokens: (params: Omit<CreateMessageParams, "max_tokens" | "web_search">) => Promise<{
            model: string;
            input_tokens: number;
        }>;
    };
    models: {
        list: () => Promise<{
            object: "list";
            data: Array<Record<string, unknown>>;
        }>;
        retrieve: (id: string) => Promise<Record<string, unknown>>;
    };
    files: {
        list: () => Promise<{
            object: "list";
            data: Array<Record<string, unknown>>;
        }>;
        upload: (file: File | Blob, filename?: string) => Promise<Record<string, unknown>>;
        retrieve: (id: string) => Promise<Record<string, unknown>>;
        delete: (id: string) => Promise<{
            id: string;
            deleted: boolean;
        }>;
    };
    sessions: {
        list: () => Promise<{
            object: "list";
            data: Array<Record<string, unknown>>;
        }>;
        create: (title?: string) => Promise<Record<string, unknown>>;
        retrieve: (id: string) => Promise<Record<string, unknown>>;
        delete: (id: string) => Promise<{
            id: string;
            deleted: boolean;
        }>;
    };
}
