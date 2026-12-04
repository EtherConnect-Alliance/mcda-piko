import Link from "next/link";
import type { Metadata } from "next";

import { Button } from "@/components/base/buttons/button";
import { ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { ProjectCard } from "@/components/projects/project-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/section";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { OPEN_SOURCE_LABELS, PROJECT_LIST_PAGE_SIZE, REVIEW_STATUS_LABELS } from "@/lib/constants";
import { getProjectList } from "@/lib/queries/projects";
import { getProjectTypes } from "@/lib/queries/taxonomy";
import { cx } from "@/utils/cx";

export const metadata: Metadata = {
  title: "项目目录",
  description: "浏览 MCDA 联盟成员发布的第三方启动器、服务端工具、面板、材质与组件项目。",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function filterHref(params: SearchParams, patch: Record<string, string | undefined>) {
  const merged = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const single = first(value);
    if (single) merged.set(key, single);
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value) merged.set(key, value);
    else merged.delete(key);
  }
  merged.delete("page");
  const query = merged.toString();
  return query ? `/projects?${query}` : "/projects";
}

const chipClass = (active: boolean) =>
  cx(
    "inline-flex items-center rounded-full border px-3 py-1 text-caption-1-medium transition-colors",
    active
      ? "border-accent-500 bg-accent-500 text-text-white"
      : "border-border-button-default bg-background-primary-default text-text-secondary hover:border-border-button-hover hover:text-text-primary",
  );

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const q = first(params.q) ?? "";
  const type = first(params.type) ?? "";
  const review = first(params.review) ?? "";
  const openSource = first(params.openSource) ?? "";
  const sort = first(params.sort) === "newest" ? "newest" : first(params.sort) === "name" ? "name" : "rank";
  const page = Number.parseInt(first(params.page) ?? "1", 10) || 1;

  const [types, result] = await Promise.all([
    getProjectTypes(),
    getProjectList({
      q,
      type: type || undefined,
      review: review || undefined,
      openSource: openSource || undefined,
      sort,
      page,
      pageSize: PROJECT_LIST_PAGE_SIZE,
    }),
  ]);

  const hasFilters = Boolean(q || type || review || openSource || sort !== "rank");

  return (
    <div>
      <PageHeader
        eyebrow="Projects"
        title="项目目录"
        description="浏览联盟成员独立开发与运营的《Minecraft》第三方工具与资源。"
        actions={
          <ButtonLink href="/dashboard/projects/new" size="small">
            发布项目
          </ButtonLink>
        }
      />

      <div className="mx-auto max-w-7xl px-6 py-8 sm:py-10">
        <div className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-4 sm:p-5">
          <form action="/projects" method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:max-w-sm">
              <Input
                name="q"
                defaultValue={q}
                placeholder="搜索项目名称、简称或简介"
                aria-label="搜索项目"
              />
            </div>
            {type ? <input type="hidden" name="type" value={type} /> : null}
            {review ? <input type="hidden" name="review" value={review} /> : null}
            {openSource ? <input type="hidden" name="openSource" value={openSource} /> : null}
            {sort !== "rank" ? <input type="hidden" name="sort" value={sort} /> : null}
            <div className="flex items-center gap-2">
              <Button type="submit" size="small">
                搜索
              </Button>
              {hasFilters ? (
                <ButtonLink href="/projects" variant="ghost" size="small">
                  清除筛选
                </ButtonLink>
              ) : null}
            </div>
          </form>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="me-1 text-caption-1-semibold text-text-tertiary">类型</span>
              <Link href={filterHref(params, { type: undefined })} className={chipClass(!type)}>
                全部
              </Link>
              {types.map((item) => (
                <Link
                  key={item.key}
                  href={filterHref(params, { type: item.key })}
                  className={chipClass(type === item.key)}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="me-1 text-caption-1-semibold text-text-tertiary">审查</span>
              <Link href={filterHref(params, { review: undefined })} className={chipClass(!review)}>
                全部
              </Link>
              {(Object.keys(REVIEW_STATUS_LABELS) as (keyof typeof REVIEW_STATUS_LABELS)[]).map(
                (key) => (
                  <Link
                    key={key}
                    href={filterHref(params, { review: key })}
                    className={chipClass(review === key)}
                  >
                    {REVIEW_STATUS_LABELS[key]}
                  </Link>
                ),
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="me-1 text-caption-1-semibold text-text-tertiary">开源状态</span>
              <Link href={filterHref(params, { openSource: undefined })} className={chipClass(!openSource)}>
                全部
              </Link>
              {(Object.keys(OPEN_SOURCE_LABELS) as (keyof typeof OPEN_SOURCE_LABELS)[]).map((key) => (
                <Link
                  key={key}
                  href={filterHref(params, { openSource: key })}
                  className={chipClass(openSource === key)}
                >
                  {OPEN_SOURCE_LABELS[key]}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="me-1 text-caption-1-semibold text-text-tertiary">排序</span>
              <Link href={filterHref(params, { sort: undefined })} className={chipClass(sort === "rank")}>
                推荐优先
              </Link>
              <Link href={filterHref(params, { sort: "newest" })} className={chipClass(sort === "newest")}>
                最新发布
              </Link>
              <Link href={filterHref(params, { sort: "name" })} className={chipClass(sort === "name")}>
                按名称
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-body-2-regular text-text-tertiary">
            共 <span className="text-text-primary">{result.total}</span> 个项目
            {q ? `，匹配「${q}」` : ""}
          </p>
        </div>

        {result.items.length > 0 ? (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
            <PaginationNav
              basePath="/projects"
              searchParams={params}
              page={result.page}
              totalPages={result.totalPages}
            />
          </>
        ) : (
          <div className="mt-4">
            <EmptyState
              title={hasFilters ? "没有匹配的项目" : "项目目录还是空的"}
              description={
                hasFilters
                  ? "换一个关键词或清除筛选条件试试。"
                  : "认证开发者可以发布第一个项目，把作品放进联盟目录。"
              }
              action={
                hasFilters ? (
                  <ButtonLink href="/projects" variant="secondary">
                    清除筛选
                  </ButtonLink>
                ) : (
                  <ButtonLink href="/register">成为开发者</ButtonLink>
                )
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
