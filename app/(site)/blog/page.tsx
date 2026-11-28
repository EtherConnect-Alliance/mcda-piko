import type { Metadata } from "next";
import Link from "next/link";

import { PostCard } from "@/components/blog/post-card";
import { ButtonLink } from "@/components/base/buttons/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/section";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { isAdmin, getCurrentUser } from "@/lib/auth";
import { BLOG_LIST_PAGE_SIZE, POST_CATEGORY_LABELS } from "@/lib/constants";
import { getPosts } from "@/lib/queries/posts";
import { cx } from "@/utils/cx";

export const metadata: Metadata = {
  title: "新闻动态",
  description: "MCDA 的标准更新、成员动态、评优资讯与联盟活动公告。",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const chipClass = (active: boolean) =>
  cx(
    "inline-flex items-center rounded-full border px-3 py-1 text-caption-1-medium transition-colors",
    active
      ? "border-accent-500 bg-accent-500 text-text-white"
      : "border-border-button-default bg-background-primary-default text-text-secondary hover:border-border-button-hover hover:text-text-primary",
  );

export default async function BlogPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const category = first(params.category) ?? "";
  const page = Number.parseInt(first(params.page) ?? "1", 10) || 1;

  const [result, user] = await Promise.all([
    getPosts({ page, pageSize: BLOG_LIST_PAGE_SIZE, category }),
    getCurrentUser(),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="News"
        title="新闻动态"
        description="联盟公告由系统管理员统一发布：标准进展、成员动态、评优资讯与联盟活动。"
        actions={
          isAdmin(user) ? (
            <ButtonLink href="/dashboard/admin/posts" size="small">
              管理公告
            </ButtonLink>
          ) : null
        }
      />

      <div className="mx-auto max-w-7xl px-6 py-8 sm:py-10">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/blog" className={chipClass(!category)}>
            全部
          </Link>
          {(Object.keys(POST_CATEGORY_LABELS) as (keyof typeof POST_CATEGORY_LABELS)[]).map((key) => (
            <Link key={key} href={`/blog?category=${key}`} className={chipClass(category === key)}>
              {POST_CATEGORY_LABELS[key]}
            </Link>
          ))}
        </div>

        {result.items.length > 0 ? (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
            <PaginationNav
              basePath="/blog"
              searchParams={params}
              page={result.page}
              totalPages={result.totalPages}
            />
          </>
        ) : (
          <div className="mt-6">
            <EmptyState
              title="暂无动态"
              description="联盟进展、成员故事与活动消息会在这里发布。"
              action={<ButtonLink href="/projects" variant="secondary">浏览联盟项目</ButtonLink>}
            />
          </div>
        )}
      </div>
    </div>
  );
}
