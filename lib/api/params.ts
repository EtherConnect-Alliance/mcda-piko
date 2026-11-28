import { z } from "zod";

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().max(64).optional(),
  status: z.enum(["normal", "recommended", "excellent"]).optional(),
  type: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{1,39}$/, "type 必须是合法的类型 key")
    .optional(),
  openSource: z.enum(["full", "partial", "closed"]).optional(),
  sort: z.enum(["rank", "newest", "name"]).default("rank"),
  organization: z.string().max(48).optional(),
  owner: z.string().max(32).optional(),
  category: z.enum(["announcement", "member", "event"]).optional(),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; details: { param: string; message: string }[] };

export function parseListQuery(url: URL): ParseResult<ListQuery> {
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = listQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      details: parsed.error.issues.map((issue) => ({
        param: String(issue.path[0] ?? "query"),
        message: issue.message,
      })),
    };
  }
  return { ok: true, data: parsed.data };
}

export function parsePaginationOnly(url: URL): ParseResult<{ page: number; pageSize: number; q?: string }> {
  const parsed = z
    .object({
      page: z.coerce.number().int().min(1).max(10000).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
      q: z.string().max(64).optional(),
    })
    .safeParse(Object.fromEntries(url.searchParams.entries()));

  if (!parsed.success) {
    return {
      ok: false,
      details: parsed.error.issues.map((issue) => ({
        param: String(issue.path[0] ?? "query"),
        message: issue.message,
      })),
    };
  }
  return { ok: true, data: parsed.data };
}
