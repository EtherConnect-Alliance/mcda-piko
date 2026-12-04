"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { actionFailure, fail, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  claimApplicationSchema,
  formString,
  organizationSchema,
  projectCreateSchema,
  reviewSchema,
} from "@/lib/validation";
import { actionAdmin, actionUser, isRedirectError, parseWith } from "@/lib/actions/helpers";

function refreshClaims() {
  revalidatePath("/", "layout");
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/projects");
  revalidatePath("/dashboard/admin/organizations");
  revalidatePath("/projects");
  revalidatePath("/organizations");
}

function organizationInput(formData: FormData) {
  return {
    name: formString(formData, "name"),
    slug: formString(formData, "slug"),
    shortName: formString(formData, "shortName"),
    description: formString(formData, "description"),
    websiteUrl: formString(formData, "websiteUrl"),
    contact: formString(formData, "contact"),
    iconUrl: formString(formData, "iconUrl"),
    coverUrl: formString(formData, "coverUrl"),
  };
}

export async function createUnclaimedOrganizationAction(
  _prev: ActionResult<{ id: string }> | undefined,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    await actionAdmin();
    const input = parseWith(organizationSchema, organizationInput(formData));
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("admin_create_unclaimed_organization", {
      p_name: input.name,
      p_slug: input.slug,
      p_short_name: input.shortName,
      p_description: input.description,
      p_website_url: input.websiteUrl,
      p_contact: input.contact,
      p_icon_url: input.iconUrl,
      p_cover_url: input.coverUrl,
    });

    if (error) {
      if (error.code === "23505") {
        return fail("conflict", "该组织短链已被占用，请换一个。", {
          slug: "该组织短链已被占用。",
        });
      }
      return actionFailure(error, "创建待认领组织失败，请稍后再试。");
    }

    refreshClaims();
    revalidatePath("/dashboard/admin/organizations");
    redirect(`/organizations/${input.slug}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "创建待认领组织失败，请稍后再试。");
  }
}

export async function createUnclaimedProjectAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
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

    if (input.ownerKind === "organization" && !input.organizationId) {
      return fail("bad_request", "请选择要绑定的待认领组织。", {
        organizationId: "请选择待认领组织。",
      });
    }

    const intent = formString(formData, "intent") === "hidden" ? "hidden" : "normal";
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("admin_create_unclaimed_project", {
      p_name: input.name,
      p_short_name: input.shortName,
      p_short_id: input.shortId,
      p_type_key: input.typeKey,
      p_open_source: input.openSource,
      p_license: input.license,
      p_website_url: input.websiteUrl,
      p_docs_url: input.docsUrl,
      p_copyright_text: input.copyrightText,
      p_privacy_url: input.privacyUrl,
      p_terms_url: input.termsUrl,
      p_readme: input.readme,
      p_icon_url: input.iconUrl,
      p_cover_url: input.coverUrl,
      p_promo_images: input.promoImages,
      p_organization_id: input.ownerKind === "organization" ? input.organizationId : null,
      p_status_key: intent,
    });

    if (error) {
      if (error.code === "23505") {
        return fail("conflict", "该短 ID 已被占用，请换一个。", { shortId: "该短 ID 已被占用。" });
      }
      if (/organization is not claimable/i.test(error.message)) {
        return fail("conflict", "该组织已被认领或当前不可绑定，请重新选择。", {
          organizationId: "请选择仍待认领的组织。",
        });
      }
      return actionFailure(error, "创建待认领项目失败，请稍后再试。");
    }

    refreshClaims();
    revalidatePath("/dashboard/admin/projects");
    redirect(`/projects/${input.shortId}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "创建待认领项目失败，请稍后再试。");
  }
}

export async function submitClaimApplicationAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const input = parseWith(claimApplicationSchema, {
      targetType: formString(formData, "targetType"),
      targetId: formString(formData, "targetId"),
      proof: formString(formData, "proof"),
      githubUrl: formString(formData, "githubUrl"),
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("submit_claim_application", {
      p_target_type: input.targetType,
      p_target: input.targetId,
      p_proof: input.proof,
      p_github_url: input.githubUrl,
    });

    if (error) {
      if (error.code === "23505") {
        return fail("conflict", "您已有一条待审核的认领申请，请勿重复提交。");
      }
      if (/is not claimable/i.test(error.message)) {
        return fail("conflict", "该项目或组织已被认领，无法继续申请。");
      }
      return actionFailure(error, "提交认领申请失败，请稍后再试。");
    }

    refreshClaims();
    return { ok: true, message: "认领申请已提交，请等待管理员审核。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "提交认领申请失败，请稍后再试。");
  }
}

export async function reviewClaimApplicationAction(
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
    const { error } = await supabase.rpc("review_claim_application", {
      p_application: input.id,
      p_approve: input.decision === "approve",
      p_note: input.note,
    });

    if (error) {
      if (/no longer pending|no longer claimable/i.test(error.message)) {
        return fail("conflict", "该申请或认领目标已被其他审核操作处理，请刷新查看。");
      }
      return actionFailure(error, "审核认领申请失败。");
    }

    refreshClaims();
    return {
      ok: true,
      message: input.decision === "approve" ? "已通过申请并完成归属绑定。" : "已驳回认领申请。",
    };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "审核认领申请失败。");
  }
}
