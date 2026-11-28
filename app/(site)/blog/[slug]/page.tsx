/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftSLine } from "@remixicon/react";

import { Chip } from "@/components/base/badges/chip";
import { Markdown } from "@/components/markdown/markdown";
import { POST_CATEGORY_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { getPostBySlug } from "@/lib/queries/posts";
import { excerpt } from "@/lib/text";
import type { PostCategory } from "@/lib/constants";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug).catch(() => null);
  if (!post) return { title: "公告未找到" };
  return {
    title: post.title,
    description: post.excerpt || excerpt(post.content, 160),
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt || excerpt(post.content, 160),
      images: post.cover_url ? [post.cover_url] : undefined,
      publishedTime: post.published_at ?? undefined,
    },
  };
}

export default async function BlogDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const category =
    POST_CATEGORY_LABELS[post.category as PostCategory] ?? POST_CATEGORY_LABELS.announcement;

  return (
    <article>
      {post.cover_url ? (
        <div className="h-48 w-full overflow-hidden bg-background-secondary-default sm:h-72">
          <img src={post.cover_url} alt="" className="size-full object-cover" />
        </div>
      ) : null}

      <div className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1 text-caption-1-medium text-text-tertiary hover:text-text-primary"
        >
          <RiArrowLeftSLine className="size-4" aria-hidden />
          返回新闻动态
        </Link>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Chip color="neutral">{category}</Chip>
          {post.pinned ? <Chip color="lime">置顶</Chip> : null}
        </div>

        <h1 className="mt-4 text-title-1-semibold text-text-primary">{post.title}</h1>
        <p className="mt-3 text-caption-1-regular text-text-tertiary">
          {post.author?.display_name ? `${post.author.display_name} · ` : ""}
          {formatDateTime(post.published_at ?? post.created_at)}
        </p>

        {post.excerpt ? (
          <p className="mt-6 rounded-2xl border border-border-button-default bg-background-secondary-default px-4 py-3 text-body-regular leading-relaxed text-text-secondary">
            {post.excerpt}
          </p>
        ) : null}

        <div className="mt-8">
          <Markdown>{post.content}</Markdown>
        </div>
      </div>
    </article>
  );
}
