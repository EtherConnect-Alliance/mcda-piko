"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { actionFailure, ActionError, fail, type ActionResult } from "@/lib/errors";
import { RESERVED_HANDLES } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  fieldErrorsFrom,
  formString,
  passwordChangeSchema,
  profileSchema,
  completeProfileSchema,
} from "@/lib/validation";
import { actionUser, isRedirectError, parseWith } from "@/lib/actions/helpers";

async function saveProfile(formData: FormData, completing: boolean): Promise<ActionResult<void>> {
  try {
    const user = await actionUser();

    const labels = formData.getAll("linkLabel").map(String);
    const urls = formData.getAll("linkUrl").map(String);
    const links = urls
      .map((url, index) => ({ label: (labels[index] ?? "").trim(), url: url.trim() }))
      .filter((link) => link.url.length > 0)
      .slice(0, 5);

    const schema = completing ? completeProfileSchema : profileSchema;
    const input = parseWith(schema, {
      displayName: formString(formData, "displayName"),
      handle: formString(formData, "handle"),
      bio: formString(formData, "bio"),
      avatarUrl: formString(formData, "avatarUrl"),
      links,
    });

    if (RESERVED_HANDLES.has(input.handle)) {
      throw new ActionError("bad_request", "该短名由系统保留，请换一个。", {
        handle: "该短名由系统保留，请换一个。",
      });
    }

    for (const link of input.links) {
      if (!/^https?:\/\//i.test(link.url) || link.url.length > 500) {
        throw new ActionError("bad_request", "个人链接必须是 http(s) 地址。", {
          links: "个人链接必须是 http(s) 地址。",
        });
      }
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: input.displayName,
        handle: input.handle,
        bio: input.bio || null,
        avatar_url: input.avatarUrl || null,
        links: input.links,
      })
      .eq("id", user.authId);

    if (error) {
      if (error.code === "23505") {
        return fail("conflict", "该短名已被占用，请换一个。", { handle: "该短名已被占用。" });
      }
      throw error;
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "资料已更新。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "资料更新失败，请稍后再试。");
  }
}

export async function updateProfileAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  return saveProfile(formData, false);
}

export async function completeProfileAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const result = await saveProfile(formData, true);
  if (result.ok) redirect("/dashboard");
  return result;
}

export async function changePasswordAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    await actionUser();
    const parsed = passwordChangeSchema.safeParse({
      password: formString(formData, "password"),
      confirmPassword: formString(formData, "confirmPassword"),
    });
    if (!parsed.success) {
      return fail("bad_request", "请检查密码", fieldErrorsFrom(parsed.error));
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return actionFailure(error, "密码更新失败，请稍后再试。");

    return { ok: true, message: "密码已更新。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "密码更新失败，请稍后再试。");
  }
}
