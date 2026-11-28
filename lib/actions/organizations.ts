"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { actionFailure, fail, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  formString,
  inviteSchema,
  organizationSchema,
} from "@/lib/validation";
import { actionDeveloper, actionUser, isRedirectError, parseWith } from "@/lib/actions/helpers";
import { findProfileByHandle } from "@/lib/queries/organizations";

function revalidateOrg(orgId?: string) {
  revalidatePath("/", "layout");
  revalidatePath("/organizations");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/organizations");
  if (orgId) revalidatePath(`/dashboard/organizations/${orgId}`);
}

export async function createOrganizationAction(
  _prev: ActionResult<{ id: string }> | undefined,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    await actionDeveloper();
    const input = parseWith(organizationSchema, {
      name: formString(formData, "name"),
      slug: formString(formData, "slug"),
      shortName: formString(formData, "shortName"),
      description: formString(formData, "description"),
      websiteUrl: formString(formData, "websiteUrl"),
      contact: formString(formData, "contact"),
      iconUrl: formString(formData, "iconUrl"),
      coverUrl: formString(formData, "coverUrl"),
    });

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("create_organization", {
      p_name: input.name,
      p_slug: input.slug,
      p_short_name: input.shortName,
      p_description: input.description,
      p_website_url: input.websiteUrl,
      p_contact: input.contact,
      p_icon_url: input.iconUrl,
      p_cover_url: input.coverUrl,
    });

    if (error) return actionFailure(error, "创建组织失败，请稍后再试。");

    revalidateOrg(typeof data === "string" ? data : undefined);
    redirect(`/dashboard/organizations/${data as string}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "创建组织失败，请稍后再试。");
  }
}

export async function updateOrganizationAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const orgId = formString(formData, "organizationId");
    if (!orgId) return fail("bad_request", "缺少组织 ID。");

    const input = parseWith(organizationSchema, {
      name: formString(formData, "name"),
      slug: formString(formData, "slug"),
      shortName: formString(formData, "shortName"),
      description: formString(formData, "description"),
      websiteUrl: formString(formData, "websiteUrl"),
      contact: formString(formData, "contact"),
      iconUrl: formString(formData, "iconUrl"),
      coverUrl: formString(formData, "coverUrl"),
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("organizations")
      .update({
        name: input.name,
        slug: input.slug,
        short_name: input.shortName || null,
        description: input.description,
        website_url: input.websiteUrl || null,
        contact: input.contact || null,
        icon_url: input.iconUrl || null,
        cover_url: input.coverUrl || null,
      })
      .eq("id", orgId);

    if (error) return actionFailure(error, "保存失败，请稍后再试。");

    revalidateOrg(orgId);
    return { ok: true, message: "组织资料已保存。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "保存失败，请稍后再试。");
  }
}

export async function resubmitOrganizationAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const orgId = formString(formData, "organizationId");
    if (!orgId) return fail("bad_request", "缺少组织 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc("resubmit_organization", { p_org: orgId });
    if (error) return actionFailure(error, "重新提交失败。");

    revalidateOrg(orgId);
    return { ok: true, message: "已重新提交审核。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "重新提交失败。");
  }
}

export async function inviteMemberAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const user = await actionUser();
    const orgId = formString(formData, "organizationId");
    const input = parseWith(inviteSchema, {
      handle: formString(formData, "handle"),
      role: formString(formData, "role") || "member",
    });

    const invitee = await findProfileByHandle(input.handle);
    if (!invitee) return fail("not_found", "没有找到这个短名。", { handle: "没有找到这个短名。" });
    if (invitee.id === user.authId) return fail("bad_request", "不能邀请自己。");
    if (invitee.role !== "developer" && invitee.role !== "admin") {
      return fail("bad_request", "只能邀请已认证的开发者。", { handle: "该用户尚未通过开发者认证。" });
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("organization_invitations").insert({
      org_id: orgId,
      inviter_id: user.authId,
      invitee_id: invitee.id,
      role: input.role,
    });

    if (error) {
      if (error.code === "23505") return fail("conflict", "已经有一条待处理的邀请。");
      return actionFailure(error, "发送邀请失败。");
    }

    revalidateOrg(orgId);
    return { ok: true, message: `已向 @${invitee.handle} 发送邀请。` };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "发送邀请失败。");
  }
}

export async function revokeInvitationAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const id = formString(formData, "invitationId");
    if (!id) return fail("bad_request", "缺少邀请 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("organization_invitations").delete().eq("id", id);
    if (error) return actionFailure(error, "撤回失败。");

    revalidatePath("/dashboard");
    return { ok: true, message: "邀请已撤回。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "撤回失败。");
  }
}

export async function respondInvitationAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const id = formString(formData, "invitationId");
    const decision = formString(formData, "decision");
    if (!id) return fail("bad_request", "缺少邀请 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } =
      decision === "accept"
        ? await supabase.rpc("accept_organization_invitation", { p_invitation: id })
        : await supabase.rpc("decline_organization_invitation", { p_invitation: id });

    if (error) return actionFailure(error, "处理邀请失败。");

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/invitations");
    return { ok: true, message: decision === "accept" ? "已加入组织。" : "已拒绝邀请。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "处理邀请失败。");
  }
}

export async function updateMemberRoleAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const orgId = formString(formData, "organizationId");
    const userId = formString(formData, "userId");
    const role = formString(formData, "role");
    if (!orgId || !userId || (role !== "admin" && role !== "member")) {
      return fail("bad_request", "参数不完整。");
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("organization_members")
      .update({ role })
      .eq("org_id", orgId)
      .eq("user_id", userId);
    if (error) return actionFailure(error, "修改成员角色失败。");

    revalidateOrg(orgId);
    return { ok: true, message: "成员角色已更新。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "修改成员角色失败。");
  }
}

export async function removeMemberAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const orgId = formString(formData, "organizationId");
    const userId = formString(formData, "userId");
    if (!orgId || !userId) return fail("bad_request", "参数不完整。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("organization_members")
      .delete()
      .eq("org_id", orgId)
      .eq("user_id", userId);
    if (error) return actionFailure(error, "移除成员失败。");

    revalidateOrg(orgId);
    return { ok: true, message: "成员已移除。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "移除成员失败。");
  }
}

export async function leaveOrganizationAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    const user = await actionUser();
    const orgId = formString(formData, "organizationId");
    if (!orgId) return fail("bad_request", "缺少组织 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("organization_members")
      .delete()
      .eq("org_id", orgId)
      .eq("user_id", user.authId);
    if (error) return actionFailure(error, "退出组织失败。");

    revalidateOrg(orgId);
    return { ok: true, message: "已退出组织。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "退出组织失败。");
  }
}
