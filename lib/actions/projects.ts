"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { actionFailure, fail, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formString, projectCreateSchema, projectUpdateSchema } from "@/lib/validation";
import {
  actionAdmin,
  actionDeveloper,
  actionUser,
  isRedirectError,
  parseWith,
} from "@/lib/actions/helpers";
import { getMyOrganizations, getOrganizationById } from "@/lib/queries/organizations";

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
    await actionUser();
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
      statusKey: formString(formData, "statusKey") || "normal",
    });

    const supabase = await createSupabaseServerClient();

    const { data: status } = await supabase
      .from("project_statuses")
      .select("key, owner_settable, is_active")
      .eq("key", input.statusKey)
      .maybeSingle();

    if (!status) return fail("bad_request", "未知的项目状态。");
    if (!status.owner_settable || !status.is_active) {
      return fail("forbidden", "该状态只能由管理员设置。");
    }

    const { error } = await supabase
      .from("projects")
      .update({
        ...basePayload(input),
        status_key: input.statusKey,
      })
      .eq("id", id);

    if (error) return actionFailure(error, "保存失败，请稍后再试。");

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard/projects");
    revalidatePath(`/projects/${formString(formData, "shortId")}`);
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

export async function deleteProjectAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const id = formString(formData, "projectId");
    if (!id) return fail("bad_request", "缺少项目 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) return actionFailure(error, "删除失败。");

    revalidatePath("/", "layout");
    revalidatePath("/projects");
    revalidatePath("/dashboard/projects");
    return { ok: true, message: "项目已删除。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "删除失败。");
  }
}
