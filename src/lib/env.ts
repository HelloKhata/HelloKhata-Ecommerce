import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  ERP_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
  ERP_APP_URL: z
    .union([z.literal(""), z.url()])
    .optional()
    .transform((url) => (url ? new URL(url).origin : undefined)),
  ROOT_DOMAIN: z.string().regex(/^[a-z0-9.-]+(:\d+)?$/),
  APP_KEY: z
    .string()
    .refine((key) => Buffer.from(key, "base64").length === 32, "must be 32 bytes in base64"),
  CLIENT_IP_HEADER: z.string().optional(),
});

let parsed: z.infer<typeof schema> | undefined;

/** Settings from the environment. Read on first use, because `next build` runs without them. */
export function env() {
  return (parsed ??= schema.parse(process.env));
}
