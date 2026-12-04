"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";
import { geetestPayloadFromForm, validateGeetest } from "@/lib/geetest";
import {
  actionFailure,
  fail,
  type ActionResult,
} from "@/lib/errors";
import {
  fieldErrorsFrom,
  formString,
  loginSchema,
  passwordChangeSchema,
  registerSchema,
} from "@/lib/validation";

function safeNext(value: string) {
  return value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

function confirmationRedirect(next = "/complete-profile") {
  return `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(safeNext(next))}`;
}

async function captchaError(formData: FormData) {
  const result = await validateGeetest(geetestPayloadFromForm(formData));
  if (result.ok) return null;
  return fail("captcha_failed", "人机验证未通过，请重新验证。");
}

export async function registerAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const parsed = registerSchema.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
    acceptTerms: formString(formData, "acceptTerms"),
  });

  if (!parsed.success) {
    return fail("bad_request", "请检查表单内容", fieldErrorsFrom(parsed.error));
  }

  const captcha = await captchaError(formData);
  if (captcha) return captcha;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: confirmationRedirect(),
      },
    });

    if (error) {
      return actionFailure(error, "注册失败，请稍后再试。");
    }

    // Supabase returns a user with an empty identities array when the email is
    // already registered. Keep the response generic to avoid enumeration.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return {
        ok: true,
        message: "如果该邮箱可以注册，确认邮件已经发送，请查收。",
      };
    }

    revalidatePath("/", "layout");

    if (data.session) {
      redirect("/complete-profile");
    }

    return {
      ok: true,
      message: "确认邮件已发送。请点击邮件中的链接验证邮箱，并继续完善个人信息。",
    };
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
    return actionFailure(error, "注册失败，请稍后再试。");
  }
}

export async function loginAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const parsed = loginSchema.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });

  if (!parsed.success) {
    return fail("bad_request", "请检查邮箱和密码", fieldErrorsFrom(parsed.error));
  }

  const next = safeNext(formString(formData, "next"));

  const captcha = await captchaError(formData);
  if (captcha) return captcha;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      if (error.code === "email_not_confirmed" || /email not confirmed/i.test(error.message)) {
        return fail(
          "email_not_confirmed",
          "邮箱尚未确认。请先点击确认邮件中的链接，或重新发送确认邮件。",
        );
      }
      return fail("unauthorized", "邮箱或密码错误。");
    }

    if (data.user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("status")
        .eq("id", data.user.id)
        .maybeSingle<{ status: string }>();

      if (profile?.status === "suspended") {
        await supabase.auth.signOut();
        return fail("suspended", "该账号已被停用，请联系联盟管理员。");
      }
    }

    revalidatePath("/", "layout");
    redirect(next);
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
    return actionFailure(error, "登录失败，请稍后再试。");
  }
}

export async function resendConfirmationAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const email = formString(formData, "email").trim().toLowerCase();
  if (!email) return fail("bad_request", "请输入邮箱地址");

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: confirmationRedirect() },
    });
    if (error) {
      // Rate limits and unknown addresses get the same generic answer.
      console.warn("[mcda] resend confirmation:", error.message);
    }
    return { ok: true, message: "如果该邮箱尚未确认，确认邮件已重新发送。请稍后再试。" };
  } catch (error) {
    return actionFailure(error, "发送失败，请稍后再试。");
  }
}

export async function requestPasswordResetAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const email = formString(formData, "email").trim().toLowerCase();
  if (!email) return fail("bad_request", "请输入邮箱地址");

  const captcha = await captchaError(formData);
  if (captcha) return captcha;

  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
    });
    return {
      ok: true,
      message: "如果该邮箱已注册，重置密码的邮件已经发送，请查收。",
    };
  } catch (error) {
    return actionFailure(error, "发送失败，请稍后再试。");
  }
}

export async function resetPasswordAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  const parsed = passwordChangeSchema.safeParse({
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return fail("bad_request", "请检查密码", fieldErrorsFrom(parsed.error));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      return fail("unauthorized", "重置链接已失效，请重新申请。");
    }
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return actionFailure(error, "重置失败，请重新申请重置邮件。");

    revalidatePath("/", "layout");
    redirect("/login?reset=1");
  } catch (error) {
    if ((error as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw error;
    return actionFailure(error, "重置失败，请稍后再试。");
  }
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
