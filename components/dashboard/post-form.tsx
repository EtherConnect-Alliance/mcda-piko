"use client";

import { useActionState } from "react";

import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";
import { FormMessage } from "@/components/auth/form-message";
import { ImageField } from "@/components/forms/image-field";
import { MarkdownEditor } from "@/components/forms/markdown-editor";
import { SubmitButton } from "@/components/forms/submit-button";
import { savePostAction } from "@/lib/actions/posts";
import { POST_CATEGORY_LABELS } from "@/lib/constants";
import type { PostJoined } from "@/lib/types";

export function PostForm({ post }: { post?: PostJoined }) {
  const [state, formAction, pending] = useActionState(savePostAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-5">
      {post ? <input type="hidden" name="postId" value={post.id} /> : null}

      <section className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <Input
          label="标题"
          name="title"
          defaultValue={post?.title ?? ""}
          isRequired
          isInvalid={Boolean(errors?.title)}
          errorMessage={errors?.title}
        />
        <Input
          label="短链（可选）"
          name="slug"
          defaultValue={post?.slug ?? ""}
          placeholder="post-slug"
          hint="留空会根据标题生成；只能使用小写字母、数字或连字符。"
          isInvalid={Boolean(errors?.slug)}
          errorMessage={errors?.slug}
        />
        <div>
          <Select label="分类" name="category" defaultSelectedKey={post?.category ?? "announcement"} isRequired>
            {(Object.keys(POST_CATEGORY_LABELS) as (keyof typeof POST_CATEGORY_LABELS)[]).map((key) => (
              <SelectItem key={key} id={key}>
                {POST_CATEGORY_LABELS[key]}
              </SelectItem>
            ))}
          </Select>
        </div>
        <Textarea
          label="摘要（可选）"
          name="excerpt"
          defaultValue={post?.excerpt ?? ""}
          rows={2}
          maxLength={300}
          showCount
          placeholder="列表与分享卡片上展示的摘要；留空会自动截取正文。"
        />
        <ImageField name="coverUrl" label="封面（可选）" kind="cover" defaultValue={post?.cover_url} />
      </section>

      <section className="space-y-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <MarkdownEditor
          name="content"
          label="正文"
          defaultValue={post?.content}
          rows={18}
          hint="支持 Markdown。公告会直接展示给联盟，请避免泄露内部信息。"
        />
        {errors?.content ? (
          <p className="text-caption-1-regular text-text-error-primary">{errors.content}</p>
        ) : null}
      </section>

      <section className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <Checkbox name="pinned" defaultSelected={post?.pinned ?? false}>
          置顶
        </Checkbox>
        <Checkbox name="showOnDashboard" defaultSelected={post?.show_on_dashboard ?? false}>
          显示在仪表盘公告区
        </Checkbox>
        <p className="-mt-2 text-caption-2-regular text-text-tertiary">
          勾选后，已发布的公告/变更会显示在控制台侧边栏；仅公告与变更分类会进入该区域。
        </p>
        <Select label="发布状态" name="status" defaultSelectedKey={post?.status ?? "draft"}>
          <SelectItem id="draft">草稿</SelectItem>
          <SelectItem id="published">已发布</SelectItem>
        </Select>
        <FormMessage state={state} toastSuccess />
        <SubmitButton disabled={pending}>{pending ? "保存中…" : "保存公告"}</SubmitButton>
      </section>
    </form>
  );
}
