"use server";

import { revalidatePath } from "next/cache";

import { actionFailure, fail, ActionError, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  formBoolean,
  formString,
  projectStatusSchemaForm,
  projectTypeSchema,
  reviewSchema,
  siteSettingsSchema,
  userRoleSchema,
  userSuspensionSchema,
} from "@/lib/validation";
import { actionAdmin, isRedirectError, parseWith } from "@/lib/actions/helpers";

function refreshAdmin() {
  revalidatePath("/", "layout");
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/users");
  revalidatePath("/dashboard/admin/organizations");
  revalidatePath("/dashboard/admin/projects");
  revalidatePath("/projects");
  revalidatePath("/organizations");
  revalidatePath("/members");
}

export async function reviewDeveloperApplicationAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const input = parseWith(reviewSchema, {
      id: formString(formData, "id"),
      decision: formString(formData, "decision") === "approve" ? "approve" : "reject",
      note: formString(formData, "note"),
    });

    if (input.decision === "reject" && input.note.trim().length < 2) {
      return fail("bad_request", "驳回时请填写审核意见。", { note: "请填写原因。" });
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("review_developer_application", {
      p_application: input.id,
      p_approve: input.decision === "approve",
      p_note: input.note,
    });

    if (error) return actionFailure(error, "审核失败。");

    refreshAdmin();
    return { ok: true, message: input.decision === "approve" ? "已通过开发者认证。" : "已驳回申请。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "审核失败。");
  }
}

export async function reviewOrganizationAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const input = parseWith(reviewSchema, {
      id: formString(formData, "id"),
      decision: formString(formData, "decision") === "approve" ? "approve" : "reject",
      note: formString(formData, "note"),
    });

    if (input.decision === "reject" && input.note.trim().length < 2) {
      return fail("bad_request", "驳回时请填写审核意见。", { note: "请填写原因。" });
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("review_organization", {
      p_org: input.id,
      p_approve: input.decision === "approve",
      p_note: input.note,
    });

    if (error) return actionFailure(error, "审核失败。");

    refreshAdmin();
    return { ok: true, message: input.decision === "approve" ? "组织已通过审核。" : "组织申请已驳回。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "审核失败。");
  }
}

export async function setOrganizationStatusAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const admin = await actionAdmin();
    const id = formString(formData, "id");
    const suspended = formString(formData, "suspended") === "true";
    const note = formString(formData, "note").trim();

    if (!id) return fail("bad_request", "缺少组织 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("organizations")
      .update({
        status: suspended ? "suspended" : "active",
        review_note: note || null,
        reviewed_by: admin.authId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) return actionFailure(error, "更新组织状态失败。");

    refreshAdmin();
    return { ok: true, message: suspended ? "组织已停用。" : "组织已恢复。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "更新组织状态失败。");
  }
}

export async function setUserRoleAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await actionAdmin();
    const input = parseWith(userRoleSchema, {
      userId: formString(formData, "userId"),
      role: formString(formData, "role"),
      note: formString(formData, "note"),
    });

    if (input.userId === admin.authId && input.role !== "admin") {
      return fail("bad_request", "不能移除自己的管理员身份。");
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("admin_set_user_role", {
      p_user: input.userId,
      p_role: input.role,
      p_note: input.note,
    });

    if (error) return actionFailure(error, "修改角色失败。");

    refreshAdmin();
    return { ok: true, message: "角色已更新。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "修改角色失败。");
  }
}

export async function setUserSuspensionAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    const admin = await actionAdmin();
    const input = parseWith(userSuspensionSchema, {
      userId: formString(formData, "userId"),
      suspended: formString(formData, "suspended") === "true",
      note: formString(formData, "note"),
    });

    if (input.userId === admin.authId) {
      return fail("bad_request", "不能停用自己的账号。");
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("profiles")
      .update({ status: input.suspended ? "suspended" : "active" })
      .eq("id", input.userId);

    if (error) return actionFailure(error, "更新账号状态失败。");

    refreshAdmin();
    return { ok: true, message: input.suspended ? "账号已停用。" : "账号已恢复。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "更新账号状态失败。");
  }
}

export async function saveProjectTypeAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const input = parseWith(projectTypeSchema, {
      key: formString(formData, "key"),
      label: formString(formData, "label"),
      description: formString(formData, "description"),
      sort: formString(formData, "sort") || "50",
      isActive: formBoolean(formData, "isActive"),
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("project_types").upsert({
      key: input.key,
      label: input.label,
      description: input.description || null,
      sort: input.sort,
      is_active: input.isActive,
    });

    if (error) return actionFailure(error, "保存类型失败。");

    revalidatePath("/", "layout");
    revalidatePath("/dashboard/admin/settings");
    return { ok: true, message: "项目类型已保存。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "保存类型失败。");
  }
}

export async function saveProjectStatusAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const input = parseWith(projectStatusSchemaForm, {
      key: formString(formData, "key"),
      label: formString(formData, "label"),
      description: formString(formData, "description"),
      sort: formString(formData, "sort") || "50",
      tone: formString(formData, "tone") || "soft",
      listVisible: formBoolean(formData, "listVisible"),
      detailVisibility: formString(formData, "detailVisibility") || "owner",
      ownerSettable: formBoolean(formData, "ownerSettable"),
      isActive: formBoolean(formData, "isActive"),
    });

    if (input.key === "normal" && !input.isActive) {
      throw new ActionError("bad_request", "不能停用默认状态 normal。");
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("project_statuses").upsert({
      key: input.key,
      label: input.label,
      description: input.description || null,
      sort: input.sort,
      tone: input.tone,
      list_visible: input.listVisible,
      detail_visibility: input.detailVisibility,
      owner_settable: input.ownerSettable,
      is_active: input.isActive,
    });

    if (error) return actionFailure(error, "保存状态失败。");

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard/admin/settings");
    return { ok: true, message: "项目状态已保存。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "保存状态失败。");
  }
}

export async function updateSiteSettingsAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const input = parseWith(siteSettingsSchema, {
      stage: formString(formData, "stage"),
      announcement: formString(formData, "announcement"),
      contactEmail: formString(formData, "contactEmail"),
      joinOpen: formBoolean(formData, "joinOpen"),
    });

    const supabase = await createSupabaseServerClient();
    const entries: [string, unknown][] = [
      ["stage", input.stage],
      ["announcement", input.announcement],
      ["contact_email", input.contactEmail],
      ["join_open", input.joinOpen],
    ];

    for (const [key, value] of entries) {
      const { error } = await supabase
        .from("site_settings")
        .update({ value })
        .eq("key", key);
      if (error) return actionFailure(error, "保存设置失败。");
    }

    revalidatePath("/", "layout");
    revalidatePath("/dashboard/admin/settings");
    return { ok: true, message: "站点设置已保存。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "保存设置失败。");
  }
}
