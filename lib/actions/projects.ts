"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { actionFailure, fail, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  formString,
  projectCreateSchema,
  projectMaintainerRemoveSchema,
  projectMaintainerSchema,
  projectReviewSchema,
  projectTransferSchema,
  projectUpdateSchema,
} from "@/lib/validation";
import {
  actionAdmin,
  actionDeveloper,
  actionUser,
  isRedirectError,
  parseWith,
} from "@/lib/actions/helpers";
import {
  getMyOrganizations,
  getOrganizationById,
} from "@/lib/queries/organizations";

function basePayload(input: {
  name: string;
  shortName: string;
  typeKey: string;
  openSource: "full" | "partial" | "closed";
  license: string;
  websiteUrl: string;
  docsUrl: string;
  copyrightText: string;
  privacyUrl: string;
  termsUrl: string;
  readme: string;
  iconUrl: string;
  coverUrl: string;
  promoImages: string[];
}) {
  return {
    name: input.name,
    short_name: input.shortName,
    type_key: input.typeKey,
    open_source: input.openSource,
    license: input.license,
    website_url: input.websiteUrl,
    docs_url: input.docsUrl,
    copyright_text: input.copyrightText,
    privacy_url: input.privacyUrl,
    terms_url: input.termsUrl,
    readme: input.readme,
    icon_url: input.iconUrl || null,
    cover_url: input.coverUrl || null,
    promo_images: input.promoImages,
  };
}

export async function createProjectAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const user = await actionDeveloper();
    const input = parseWith(projectCreateSchema, {
      name: formString(formData, "name"),
      shortName: formString(formData, "shortName"),
      shortId: formString(formData, "shortId"),
      typeKey: formString(formData, "typeKey"),
      openSource: formString(formData, "openSource"),
      license: formString(formData, "license"),
      websiteUrl: formString(formData, "websiteUrl"),
      docsUrl: formString(formData, "docsUrl"),
      copyrightText: formString(formData, "copyrightText"),
      privacyUrl: formString(formData, "privacyUrl"),
      termsUrl: formString(formData, "termsUrl"),
      readme: formString(formData, "readme"),
      iconUrl: formString(formData, "iconUrl"),
      coverUrl: formString(formData, "coverUrl"),
      promoImages: formString(formData, "promoImages"),
      ownerKind: formString(formData, "ownerKind") || "user",
      organizationId: formString(formData, "organizationId"),
      statusKey: formString(formData, "statusKey") || "normal",
      confirmRights: formString(formData, "confirmRights"),
    });

    const intent = formString(formData, "intent") === "hidden" ? "hidden" : "normal";

    let ownerUserId: string | null = null;
    let ownerOrganizationId: string | null = null;

    if (input.ownerKind === "organization") {
      if (!input.organizationId) {
        return fail("bad_request", "请选择要以其身份发布项目的组织。", {
          organizationId: "请选择组织。",
        });
      }
      const memberships = await getMyOrganizations(user.authId);
      const membership = memberships.find(
        (item) => item.organization?.id === input.organizationId,
      );
      if (!membership || (membership.role !== "founder" && membership.role !== "admin")) {
        return fail("forbidden", "你不是该组织的创始人或管理员。");
      }
      const organization = await getOrganizationById(input.organizationId);
      if (!organization || organization.status !== "active") {
        return fail("bad_request", "该组织尚未通过审核或已被停用。");
      }
      if (organization.claimable) {
        return fail("bad_request", "待认领组织不能作为发布身份。");
      }

      ownerOrganizationId = input.organizationId;
    } else {
      ownerUserId = user.authId;
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("projects").insert({
      ...basePayload(input),
      short_id: input.shortId,
      owner_user_id: ownerUserId,
      owner_organization_id: ownerOrganizationId,
      created_by: user.authId,
      status_key: intent,
    });

    if (error) {
      if (error.code === "23505") {
        return fail("conflict", "该短 ID 已被占用，请换一个。", { shortId: "该短 ID 已被占用。" });
      }
      return actionFailure(error, "发布失败，请稍后再试。");
    }

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard/projects");
    redirect(`/dashboard/projects?created=${encodeURIComponent(input.shortId)}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "发布失败，请稍后再试。");
  }
}

export async function updateProjectAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const user = await actionUser();
    const id = formString(formData, "projectId");
    if (!id) return fail("bad_request", "缺少项目 ID。");

    const input = parseWith(projectUpdateSchema, {
      name: formString(formData, "name"),
      shortName: formString(formData, "shortName"),
      typeKey: formString(formData, "typeKey"),
      openSource: formString(formData, "openSource"),
      license: formString(formData, "license"),
      websiteUrl: formString(formData, "websiteUrl"),
      docsUrl: formString(formData, "docsUrl"),
      copyrightText: formString(formData, "copyrightText"),
      privacyUrl: formString(formData, "privacyUrl"),
      termsUrl: formString(formData, "termsUrl"),
      readme: formString(formData, "readme"),
      iconUrl: formString(formData, "iconUrl"),
      coverUrl: formString(formData, "coverUrl"),
      promoImages: formString(formData, "promoImages"),
      statusKey: formString(formData, "statusKey"),
    });

    const supabase = await createSupabaseServerClient();

    const { data: current, error: currentError } = await supabase
      .from("projects")
      .select("status_key")
      .eq("id", id)
      .maybeSingle<{ status_key: string }>();

    if (currentError || !current) return fail("not_found", "没有找到该项目。");

    let nextStatusKey = current.status_key;
    if (input.statusKey) {
      const { data: status } = await supabase
        .from("project_statuses")
        .select("key, owner_settable, is_active")
        .eq("key", input.statusKey)
        .maybeSingle();

      if (!status) return fail("bad_request", "未知的项目状态。");
      if (status.is_active && (status.owner_settable || user.profile.role === "admin")) {
        nextStatusKey = input.statusKey;
      }
    }

    const patch: Record<string, unknown> = {
      ...basePayload(input),
      status_key: nextStatusKey,
    };

    const { error } = await supabase.from("projects").update(patch).eq("id", id);

    if (error) return actionFailure(error, "保存失败，请稍后再试。");

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath(`/projects/${formString(formData, "shortId")}`);
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${id}/edit`);
    return { ok: true, message: "项目已保存。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "保存失败，请稍后再试。");
  }
}

export async function setProjectStatusAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    const user = await actionUser();
    const id = formString(formData, "projectId");
    const statusKey = formString(formData, "statusKey");
    const note = formString(formData, "note").trim();
    if (!id || !statusKey) return fail("bad_request", "参数不完整。");

    const supabase = await createSupabaseServerClient();
    const { data: status } = await supabase
      .from("project_statuses")
      .select("key, owner_settable")
      .eq("key", statusKey)
      .maybeSingle();

    if (!status) return fail("bad_request", "未知的项目状态。");
    if (user.profile.role !== "admin" && !status.owner_settable) {
      return fail("forbidden", "该状态只能由管理员设置。");
    }

    const { error } = await supabase
      .from("projects")
      .update({ status_key: statusKey, status_note: note || null })
      .eq("id", id);

    if (error) {
      return actionFailure(error, "状态更新失败。");
    }

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard/projects");
    return { ok: true, message: "状态已更新。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "状态更新失败。");
  }
}

export async function setProjectReviewStatusAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const admin = await actionAdmin();
    const input = parseWith(projectReviewSchema, {
      projectId: formString(formData, "projectId"),
      reviewStatus: formString(formData, "reviewStatus"),
      note: formString(formData, "note"),
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("projects")
      .update({
        review_status: input.reviewStatus,
        review_note: input.note || null,
        reviewed_by: admin.authId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", input.projectId);

    if (error) return actionFailure(error, "审查状态更新失败。");

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/admin/projects");
    revalidatePath("/dashboard/projects");
    return { ok: true, message: "审查状态已更新。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "审查状态更新失败。");
  }
}

export async function addProjectMaintainerAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const input = parseWith(projectMaintainerSchema, {
      projectId: formString(formData, "projectId"),
      handle: formString(formData, "handle"),
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("add_project_maintainer", {
      p_project: input.projectId,
      p_handle: input.handle,
    });

    if (error) {
      if (error.code === "P0002") {
        return fail("not_found", "没有找到该开发者账号，或对方尚未通过开发者认证。");
      }
      if (error.code === "42501") {
        return fail("forbidden", "只有项目拥有者或管理员可以添加维护者。");
      }
      if (error.code === "22023") {
        return fail("bad_request", error.message);
      }
      return actionFailure(error, "添加维护者失败。");
    }

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${input.projectId}/edit`);
    return { ok: true, message: "维护者已添加。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "添加维护者失败。");
  }
}

export async function removeProjectMaintainerAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const input = parseWith(projectMaintainerRemoveSchema, {
      projectId: formString(formData, "projectId"),
      userId: formString(formData, "userId"),
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("remove_project_maintainer", {
      p_project: input.projectId,
      p_user: input.userId,
    });

    if (error) {
      if (error.code === "42501") {
        return fail("forbidden", "只有项目拥有者或管理员可以移除维护者。");
      }
      return actionFailure(error, "移除维护者失败。");
    }

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${input.projectId}/edit`);
    return { ok: true, message: "维护者已移除。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "移除维护者失败。");
  }
}

export async function transferProjectOwnershipAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const input = parseWith(projectTransferSchema, {
      projectId: formString(formData, "projectId"),
      targetType: formString(formData, "targetType") || "user",
      organizationId: formString(formData, "organizationId"),
      handle: formString(formData, "handle"),
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("transfer_project_ownership", {
      p_project: input.projectId,
      p_target_type: input.targetType,
      p_organization:
        input.targetType === "organization" && input.organizationId
          ? input.organizationId
          : null,
      p_handle: input.targetType === "user" ? input.handle : null,
    });

    if (error) {
      if (error.code === "42501") {
        return fail("forbidden", "你没有转移该项目的权限。");
      }
      if (error.code === "P0002") {
        return fail("not_found", "没有找到目标账号或项目。");
      }
      if (error.code === "22023") {
        return fail("bad_request", error.message);
      }
      return actionFailure(error, "转移项目失败。");
    }

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/admin/projects");
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${input.projectId}/edit`);
    return { ok: true, message: "项目归属已转移。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "转移项目失败。");
  }
}

export async function deleteProjectAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    const user = await actionUser();
    const id = formString(formData, "projectId");
    if (!id) return fail("bad_request", "缺少项目 ID。");

    const supabase = await createSupabaseServerClient();
    const { data: project } = await supabase
      .from("projects")
      .select("owner_user_id, owner_organization_id")
      .eq("id", id)
      .maybeSingle<{ owner_user_id: string | null; owner_organization_id: string | null }>();

    if (!project) return fail("not_found", "没有找到该项目。");

    let canDelete =
      user.profile.role === "admin" || project.owner_user_id === user.authId;
    if (!canDelete && project.owner_organization_id) {
      const memberships = await getMyOrganizations(user.authId);
      canDelete = memberships.some(
        (membership) =>
          membership.organization?.id === project.owner_organization_id &&
          (membership.role === "founder" || membership.role === "admin"),
      );
    }
    if (!canDelete) {
      return fail("forbidden", "只有项目拥有者、组织管理员或管理员可以删除该项目。");
    }

    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) return actionFailure(error, "删除失败。");

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/admin/projects");
    revalidatePath("/dashboard/projects");

    const redirectTo = formString(formData, "redirectTo");
    if (redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
      redirect(redirectTo);
    }

    return { ok: true, message: "项目已删除。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "删除失败。");
  }
}
