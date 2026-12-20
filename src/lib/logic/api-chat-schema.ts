import { z } from "zod";

const Part = z.union([
  z.object({ type: z.literal("text"), text: z.string().max(60_000) }).strict(),
  z.object({
    type: z.literal("image_url"),
    image_url: z.object({ url: z.string().max(6_000_000) }).strict(),
  }).strict(),
  z.object({
    type: z.literal("file"),
    file: z.object({
      filename: z.string().min(1).max(200),
      file_data: z.string().max(6_000_000),
    }).strict(),
  }).strict(),
]);

export const LogicApiChatBody = z.object({
  model: z.string().max(40).default("logic-swift-1.0"),
  messages: z
    .array(z.object({
      role: z.enum(["system", "user", "assistant"]),
      content: z.union([z.string().max(60_000), z.array(Part).max(8)]),
    }).strict())
    .min(1)
    .max(100),
  max_tokens: z.number().int().min(16).max(8192).optional(),
  stream: z.boolean().default(false),
  web_search: z.boolean().optional(),
}).strict();

export type ApiChatMessage = z.infer<typeof LogicApiChatBody>["messages"][number];
