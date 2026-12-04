"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { actionFailure, fail, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { awardSchema, formBoolean, formString } from "@/lib/validation";
import { actionAdmin, isRedirectError, parseWith } from "@/lib/actions/helpers";

function refreshAwards() {
  revalidatePath("/awards");
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/awards");
}

export async function saveAwardAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const admin = await actionAdmin();
    const awardId = formString(formData, "awardId");

    const input = parseWith(awardSchema, {
      name: formString(formData, "name"),
      type: formString(formData, "type") || "internal",
      status: formString(formData, "status") || "unpublished",
      votingEnabled: formBoolean(formData, "votingEnabled"),
      awardNames: formString(formData, "awardNames"),
      description: formString(formData, "description"),
    });

    const supabase = await createSupabaseServerClient();
    const payload = {
      name: input.name,
      type: input.type,
      status: input.status,
      voting_enabled: input.votingEnabled ?? false,
      award_names: input.awardNames,
      description: input.description || null,
    };

    const { error } = awardId
      ? await supabase.from("awards").update(payload).eq("id", awardId)
      : await supabase.from("awards").insert({ ...payload, created_by: admin.authId });

    if (error) return actionFailure(error, "保存评优失败。");

    refreshAwards();

    if (!awardId) redirect("/dashboard/admin/awards");
    return { ok: true, message: "评优已保存。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "保存评优失败。");
  }
}

export async function deleteAwardAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const awardId = formString(formData, "awardId");
    if (!awardId) return fail("bad_request", "缺少评优 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("awards").delete().eq("id", awardId);
    if (error) return actionFailure(error, "删除评优失败。");

    refreshAwards();
    return { ok: true, message: "评优已删除。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "删除评优失败。");
  }
}
