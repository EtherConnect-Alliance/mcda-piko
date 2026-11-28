import Link from "next/link";
import { RiPushpin2Line } from "@remixicon/react";

import { Chip } from "@/components/base/badges/chip";
import { POST_CATEGORY_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { excerpt } from "@/lib/text";
import type { PostCategory } from "@/lib/constants";
import type { PostJoined } from "@/lib/types";

export function PostCard({ post, featured = false }: { post: PostJoined; featured?: boolean }) {
  const categoryLabel =
    POST_CATEGORY_LABELS[post.category as PostCategory] ?? POST_CATEGORY_LABELS.announcement;

  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-5 transition-colors hover:border-border-button-hover hover:shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="caption" color={post.pinned ? "lime" : "neutral"}>
          {categoryLabel}
        </Chip>
        {post.pinned ? (
          <span className="inline-flex items-center gap-1 text-caption-1-medium text-text-tertiary">
            <RiPushpin2Line className="size-3.5" aria-hidden />
            置顶
          </span>
        ) : null}
        <span className="ms-auto text-caption-1-regular text-text-tertiary">
          {formatDate(post.published_at ?? post.created_at)}
        </span>
      </div>

      <h3 className={featured ? "mt-3 text-title-2-semibold text-text-primary" : "mt-3 text-title-3-semibold text-text-primary"}>
        <Link
          href={`/blog/${post.slug}`}
          className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-border-focus-ring"
        >
          {post.title}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-3 text-body-2-regular leading-relaxed text-text-secondary">
        {post.excerpt || excerpt(post.content, 160)}
      </p>

      <div className="mt-auto pt-4 text-caption-1-regular text-text-tertiary">
        {post.author?.display_name ? `by ${post.author.display_name}` : "MCDA"}
      </div>
    </article>
  );
}
