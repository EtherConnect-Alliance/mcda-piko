import { z } from "zod";

import { ActionError, actionFailure, type ActionResult } from "@/lib/errors";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { getMyOrganizations, type MembershipView } from "@/lib/queries/organizations";
import { fieldErrorsFrom } from "@/lib/validation";

export async function actionUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ActionError("unauthorized", "请先登录。");
  return user;
}

export async function actionDeveloper(): Promise<CurrentUser> {
  const user = await actionUser();
  if (user.profile.role !== "developer" && user.profile.role !== "admin") {
    throw new ActionError("forbidden", "需要先通过开发者认证。");
  }
  return user;
}

export async function actionAdmin(): Promise<CurrentUser> {
  const user = await actionUser();
  if (user.profile.role !== "admin") {
    throw new ActionError("forbidden", "需要管理员权限。");
  }
  return user;
}

export function parseWith<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new ActionError("bad_request", "请检查表单内容", fieldErrorsFrom(parsed.error));
  }
  return parsed.data;
}

export function actionResult<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return fn().catch((error) => actionFailure(error) as ActionResult<T>);
}

export async function organizationRole(
  memberships: MembershipView[],
  organizationId: string,
): Promise<MembershipView["role"] | null> {
  const membership = memberships.find(
    (item) => item.organization?.id === organizationId,
  );
  return membership?.role ?? null;
}

export async function requireOrgAdmin(organizationId: string) {
  const user = await actionUser();
  const memberships = await getMyOrganizations(user.authId);
  const role = await organizationRole(memberships, organizationId);
  if (user.profile.role !== "admin" && role !== "founder" && role !== "admin") {
    throw new ActionError("forbidden", "需要组织创始人或管理员权限。");
  }
  return { user, role, memberships };
}

export function isRedirectError(error: unknown) {
  return Boolean(
    (error as { digest?: string } | null)?.digest?.startsWith("NEXT_REDIRECT"),
  );
}

/** Form actions may return a result object for `useActionState`; React's
 *  `<form action>` typing only accepts void. The runtime ignores the resolved
 *  value, so pages cast when wiring an action directly. */
export type FormAction = (formData: FormData) => void | Promise<void>;
