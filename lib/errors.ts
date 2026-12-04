export type ErrorCode =
  | "bad_request"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "email_not_confirmed"
  | "suspended"
  | "captcha_failed"
  | "rate_limited"
  | "internal_error";

export type ActionResult<T = void> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; code: ErrorCode; message: string; fieldErrors?: Record<string, string> };

export class ActionError extends Error {
  code: ErrorCode;
  fieldErrors?: Record<string, string>;

  constructor(code: ErrorCode, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = "ActionError";
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function fail(code: ErrorCode, message: string, fieldErrors?: Record<string, string>): ActionResult<never> {
  return { ok: false, code, message, fieldErrors };
}

export function actionFailure(error: unknown, fallback = "操作失败，请稍后重试。"): ActionResult<never> {
  if (error instanceof ActionError) {
    return fail(error.code, error.message, error.fieldErrors);
  }

  const message = error instanceof Error ? error.message : "";
  const code = (error as { code?: string } | null)?.code ?? "";

  if (code === "23505" || /duplicate key|already exists/i.test(message)) {
    return fail("conflict", "该标识已被占用，请换一个。");
  }
  if (code === "42501" || /permission denied|row-level security/i.test(message)) {
    return fail("forbidden", "你没有执行此操作的权限。");
  }
  if (code === "PGRST116" || /no rows/i.test(message)) {
    return fail("not_found", "没有找到对应的记录。");
  }
  if (/email not confirmed/i.test(message)) {
    return fail("email_not_confirmed", "邮箱尚未确认，请先点击确认邮件中的链接。");
  }

  console.error("[mcda] action failed:", error);
  return fail("internal_error", fallback);
}

export function assertUser<T>(user: T | null | undefined): T {
  if (!user) throw new ActionError("unauthorized", "请先登录。");
  return user;
}
