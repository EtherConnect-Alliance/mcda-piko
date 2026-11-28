import Link from "next/link";
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";

import { cx } from "@/utils/cx";

type SearchParams = Record<string, string | string[] | undefined>;

function hrefFor(basePath: string, searchParams: SearchParams, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page" || value === undefined) continue;
    if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
    else params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function PaginationNav({
  basePath,
  searchParams,
  page,
  totalPages,
}: {
  basePath: string;
  searchParams: SearchParams;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const pages = Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);

  const itemClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-body-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-border-focus-ring";

  return (
    <nav className="mt-8 flex items-center justify-center gap-1" aria-label="分页">
      {page > 1 ? (
        <Link
          href={hrefFor(basePath, searchParams, page - 1)}
          className={cx(itemClass, "text-text-secondary hover:bg-background-secondary-default")}
          aria-label="上一页"
          rel="prev"
        >
          <RiArrowLeftSLine className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={cx(itemClass, "text-text-placeholder")} aria-disabled>
          <RiArrowLeftSLine className="size-4" aria-hidden />
        </span>
      )}

      {pages.map((item) =>
        item === page ? (
          <span
            key={item}
            aria-current="page"
            className={cx(itemClass, "bg-accent-500 text-text-white")}
          >
            {item}
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(basePath, searchParams, item)}
            className={cx(itemClass, "text-text-secondary hover:bg-background-secondary-default")}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link
          href={hrefFor(basePath, searchParams, page + 1)}
          className={cx(itemClass, "text-text-secondary hover:bg-background-secondary-default")}
          aria-label="下一页"
          rel="next"
        >
          <RiArrowRightSLine className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={cx(itemClass, "text-text-placeholder")} aria-disabled>
          <RiArrowRightSLine className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}
