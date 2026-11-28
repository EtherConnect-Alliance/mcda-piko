"use server";

import { revalidatePath } from "next/cache";

import { actionFailure, fail, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { developerApplicationSchema, formString } from "@/lib/validation";
import { actionUser, isRedirectError, parseWith } from "@/lib/actions/helpers";

export async function applyDeveloperAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const user = await actionUser();

    if (user.profile.role !== "user") {
      return fail("conflict", "你已经是开发者，无需重复申请。");
    }

    const input = parseWith(developerApplicationSchema, {
      statement: formString(formData, "statement"),
      portfolio: formString(formData, "portfolio"),
    });

    const supabase = await createSupabaseServerClient();

    const { data: pending } = await supabase
      .from("developer_applications")
      .select("id")
      .eq("user_id", user.authId)
      .eq("status", "pending")
      .maybeSingle();

    if (pending) {
      return fail("conflict", "你已经有一条待审核的申请，请耐心等待。");
    }

    const { error } = await supabase.from("developer_applications").insert({
      user_id: user.authId,
      statement: input.statement,
      portfolio: input.portfolio || null,
    });

    if (error) return actionFailure(error, "提交失败，请稍后再试。");

    revalidatePath("/dashboard/verification");
    revalidatePath("/dashboard");
    return { ok: true, message: "申请已提交，管理员审核后会更新你的角色。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "提交失败，请稍后再试。");
  }
}
