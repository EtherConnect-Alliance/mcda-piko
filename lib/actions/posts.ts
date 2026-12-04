"use server";

import { revalidatePath } from "next/cache";

import { actionFailure, fail, type ActionResult } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formBoolean, formString, postSchema } from "@/lib/validation";
import { actionAdmin, isRedirectError, parseWith } from "@/lib/actions/helpers";
import { excerpt, slugifyAscii } from "@/lib/text";

function postRedirect() {
  revalidatePath("/", "layout");
  revalidatePath("/blog");
  revalidatePath("/dashboard/admin/posts");
}

export async function savePostAction(
  _prev: ActionResult<void> | undefined,
  formData: FormData,
): Promise<ActionResult<void>> {
  try {
    const user = await actionAdmin();
    const postId = formString(formData, "postId");

    const input = parseWith(postSchema, {
      title: formString(formData, "title"),
      slug: formString(formData, "slug"),
      category: formString(formData, "category") || "announcement",
      excerpt: formString(formData, "excerpt"),
      content: formString(formData, "content"),
      coverUrl: formString(formData, "coverUrl"),
      pinned: formBoolean(formData, "pinned"),
      showOnDashboard: formBoolean(formData, "showOnDashboard"),
      status: formString(formData, "status") || "draft",
    });

    const slug =
      input.slug?.trim() ||
      slugifyAscii(input.title) ||
      `post-${Date.now().toString(36)}`;

    if (!/^[a-z0-9][a-z0-9-]{2,47}$/.test(slug)) {
      return fail("bad_request", "短链不合法，请使用小写字母、数字或连字符。", {
        slug: "短链不合法。",
      });
    }

    const supabase = await createSupabaseServerClient();
    const payload = {
      title: input.title,
      slug,
      category: input.category,
      excerpt: input.excerpt || excerpt(input.content, 180),
      content: input.content,
      cover_url: input.coverUrl || null,
      pinned: input.pinned ?? false,
      show_on_dashboard: input.showOnDashboard ?? false,
      status: input.status,
    };

    const { error } = postId
      ? await supabase.from("posts").update(payload).eq("id", postId)
      : await supabase.from("posts").insert({ ...payload, author_id: user.authId });

    if (error) {
      if (error.code === "23505") {
        return fail("conflict", "该短链已被占用，请换一个。", { slug: "该短链已被占用。" });
      }
      return actionFailure(error, "保存公告失败。");
    }

    postRedirect();
    revalidatePath(`/blog/${slug}`);
    return { ok: true, message: input.status === "published" ? "公告已保存并发布。" : "草稿已保存。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "保存公告失败。");
  }
}

export async function setPostStatusAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const postId = formString(formData, "postId");
    const status = formString(formData, "status") === "published" ? "published" : "draft";
    if (!postId) return fail("bad_request", "缺少公告 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("posts").update({ status }).eq("id", postId);
    if (error) return actionFailure(error, "更新公告状态失败。");

    postRedirect();
    return { ok: true, message: status === "published" ? "公告已发布。" : "公告已转为草稿。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "更新公告状态失败。");
  }
}

export async function deletePostAction(formData: FormData): Promise<ActionResult<void>> {
  try {
    await actionAdmin();
    const postId = formString(formData, "postId");
    if (!postId) return fail("bad_request", "缺少公告 ID。");

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) return actionFailure(error, "删除公告失败。");

    postRedirect();
    return { ok: true, message: "公告已删除。" };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return actionFailure(error, "删除公告失败。");
  }
}
