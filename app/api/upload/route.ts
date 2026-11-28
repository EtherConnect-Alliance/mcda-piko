import { NextResponse, type NextRequest } from "next/server";

import { MAX_COVER_BYTES, MAX_ICON_BYTES } from "@/lib/constants";
import { detectImage } from "@/lib/image";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const KINDS = new Set(["icon", "cover", "avatar", "gallery"]);

function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: { message } }, { status });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return fail("请先登录。", 401);

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return fail("跨站上传被拒绝。", 403);
    } catch {
      return fail("请求来源不合法。", 403);
    }
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("上传内容无法解析。");
  }

  const file = form.get("file");
  const kind = String(form.get("kind") ?? "icon");

  if (!(file instanceof File)) return fail("请选择图片文件。");
  if (!KINDS.has(kind)) return fail("上传类型不合法。");

  const maxBytes = kind === "cover" || kind === "gallery" ? MAX_COVER_BYTES : MAX_ICON_BYTES;
  if (file.size <= 0) return fail("文件为空。");
  if (file.size > maxBytes) {
    return fail(`图片不能超过 ${Math.round(maxBytes / (1024 * 1024))}MB。`);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectImage(bytes);
  if (!detected) return fail("只支持 PNG、JPEG、WebP 或 GIF 图片。");
  if (detected.kind === "gif" && kind !== "gallery") {
    return fail("GIF 仅支持作为项目宣传图上传。");
  }

  const path = `${user.id}/${crypto.randomUUID()}.${detected.extension}`;
  const { error } = await supabase.storage.from("media").upload(path, bytes, {
    contentType: detected.mime,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    console.error("[mcda] upload failed:", error.message);
    return fail("上传失败，请稍后再试。", 500);
  }

  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return NextResponse.json({ ok: true, url: data.publicUrl });
}
