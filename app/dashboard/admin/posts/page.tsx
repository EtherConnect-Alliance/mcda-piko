import Link from "next/link";

import { Button, ButtonLink } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { Input } from "@/components/base/input/input";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { SubmitButton } from "@/components/forms/submit-button";
import { ToastActionForm } from "@/components/forms/toast-action-form";
import { POST_CATEGORY_LABELS, POST_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { getAdminPosts } from "@/lib/queries/posts";
import { deletePostAction, setPostStatusAction } from "@/lib/actions/posts";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminPostsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const params = await searchParams;
  const q = first(params.q) ?? "";
  const posts = await getAdminPosts(q);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">公告管理</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            联盟公告与变更记录由管理员发布，内容会同步展示在新闻动态和控制台侧栏。
          </p>
        </div>
        <ButtonLink href="/dashboard/admin/posts/new" size="small">
          发布公告或变更
        </ButtonLink>
      </div>

      <SectionTabs
        ariaLabel="管理内容"
        tabs={[
          { href: "/dashboard/admin/posts", label: "公告", active: true },
          { href: "/dashboard/admin/taxonomy", label: "分类与状态", active: false },
          { href: "/dashboard/admin/settings", label: "站点设置", active: false },
        ]}
      />

      <form action="/dashboard/admin/posts" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="w-full sm:max-w-sm">
          <Input name="q" defaultValue={q} placeholder="搜索标题或摘要" aria-label="搜索公告" />
        </div>
        <Button type="submit" size="small">
          搜索
        </Button>
      </form>

      {posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
          还没有公告。
        </div>
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => (
            <li key={post.id} className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-body-medium text-text-primary">{post.title}</p>
                    <Chip variant="caption" color={post.status === "published" ? "lime" : "neutral"}>
                      {POST_STATUS_LABELS[post.status]}
                    </Chip>
                    <Chip variant="caption" color="soft">
                      {POST_CATEGORY_LABELS[post.category as keyof typeof POST_CATEGORY_LABELS] ?? post.category}
                    </Chip>
                    {post.pinned ? (
                      <Chip variant="caption" color="blue">
                        置顶
                      </Chip>
                    ) : null}
                  </div>
                  <p className="mt-1 text-caption-2-regular text-text-tertiary">
                    /blog/{post.slug} · {formatDateTime(post.updated_at)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/admin/posts/${post.id}/edit`}
                    className="text-caption-1-medium text-accent-500 hover:underline"
                  >
                    编辑
                  </Link>
                  <ToastActionForm action={setPostStatusAction}>
                    <input type="hidden" name="postId" value={post.id} />
                    <input type="hidden" name="status" value={post.status === "published" ? "draft" : "published"} />
                    <SubmitButton size="xs" variant="ghost">
                      {post.status === "published" ? "转为草稿" : "发布"}
                    </SubmitButton>
                  </ToastActionForm>
                  <ToastActionForm action={deletePostAction}>
                    <input type="hidden" name="postId" value={post.id} />
                    <SubmitButton size="xs" variant="ghost">
                      删除
                    </SubmitButton>
                  </ToastActionForm>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
