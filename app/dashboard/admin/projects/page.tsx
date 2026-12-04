import Link from "next/link";
import { RiAddLine, RiFilter3Line } from "@remixicon/react";

import { Button, ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { AdminClaimsPanel } from "@/components/dashboard/admin-claims-panel";
import { AdminProjectsTable } from "@/components/dashboard/admin-projects-table";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { requireAdmin } from "@/lib/auth";
import { getAdminProjects } from "@/lib/queries/admin";
import { getProjectStatuses } from "@/lib/queries/taxonomy";
import { ADMIN_LIST_PAGE_SIZE, REVIEW_STATUS_LABELS } from "@/lib/constants";
import { cx } from "@/utils/cx";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const tab = first(params.tab) === "claims" ? "claims" : "list";

  if (tab === "claims") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">项目管理</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            审核项目状态、项目审查与待认领项目的认领申请。
          </p>
        </div>
        <SectionTabs
          ariaLabel="项目管理"
          tabs={[
            { href: "/dashboard/admin/projects", label: "项目列表", active: false },
            {
              href: "/dashboard/admin/projects?tab=claims",
              label: "认领审核",
              active: true,
            },
          ]}
        />
        <AdminClaimsPanel targetType="project" />
      </div>
    );
  }

  const q = first(params.q) ?? "";
  const status = first(params.status) ?? "";
  const review = first(params.review) ?? "";
  const page = Math.max(1, Number.parseInt(first(params.page) ?? "1", 10) || 1);

  const [result, statuses] = await Promise.all([
    getAdminProjects({ q, status, review, page, pageSize: ADMIN_LIST_PAGE_SIZE }),
    getProjectStatuses(true),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-title-1-semibold text-text-primary">项目管理</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            查看全部项目（含隐藏、下架、屏蔽），调整状态与审查状态并记录原因。
          </p>
        </div>
        <ButtonLink href="/dashboard/admin/projects/new" size="small" leadingIcon={RiAddLine}>
          创建待认领项目
        </ButtonLink>
      </div>

      <SectionTabs
        ariaLabel="项目管理"
        tabs={[
          { href: "/dashboard/admin/projects", label: "项目列表", active: true },
          {
            href: "/dashboard/admin/projects?tab=claims",
            label: "认领审核",
            active: false,
          },
        ]}
      />

      <div className="space-y-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4">
        <form
          action="/dashboard/admin/projects"
          method="get"
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <div className="w-full sm:max-w-xs">
            <Input name="q" defaultValue={q} placeholder="搜索名称或短 ID" aria-label="搜索项目" />
          </div>
          {status ? <input type="hidden" name="status" value={status} /> : null}
          {review ? <input type="hidden" name="review" value={review} /> : null}
          <Button type="submit" size="small">
            搜索
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-2">
          <RiFilter3Line className="size-4 text-foreground-icon-tertiary" aria-hidden />
          <Link
            href="/dashboard/admin/projects"
            className={cx(
              "rounded-full border px-3 py-1 text-caption-1-medium",
              !status && !review
                ? "border-accent-500 bg-accent-500 text-text-white"
                : "border-border-button-default text-text-secondary",
            )}
          >
            全部
          </Link>
          {statuses.map((item) => (
            <Link
              key={item.key}
              href={`/dashboard/admin/projects?status=${item.key}${review ? `&review=${review}` : ""}`}
              className={cx(
                "rounded-full border px-3 py-1 text-caption-1-medium",
                status === item.key
                  ? "border-accent-500 bg-accent-500 text-text-white"
                  : "border-border-button-default text-text-secondary",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-caption-1-semibold text-text-tertiary">审查</span>
          <Link
            href={`/dashboard/admin/projects${status ? `?status=${status}` : ""}`}
            className={cx(
              "rounded-full border px-3 py-1 text-caption-1-medium",
              !review
                ? "border-accent-500 bg-accent-500 text-text-white"
                : "border-border-button-default text-text-secondary",
            )}
          >
            全部
          </Link>
          {(Object.keys(REVIEW_STATUS_LABELS) as (keyof typeof REVIEW_STATUS_LABELS)[]).map(
            (key) => (
              <Link
                key={key}
                href={`/dashboard/admin/projects?review=${key}${status ? `&status=${status}` : ""}`}
                className={cx(
                  "rounded-full border px-3 py-1 text-caption-1-medium",
                  review === key
                    ? "border-accent-500 bg-accent-500 text-text-white"
                    : "border-border-button-default text-text-secondary",
                )}
              >
                {REVIEW_STATUS_LABELS[key]}
              </Link>
            ),
          )}
        </div>
      </div>

      <p className="text-body-2-regular text-text-tertiary">
        共 <span className="text-text-primary">{result.total}</span> 个项目
      </p>

      {result.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
          没有匹配的项目。
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
            <AdminProjectsTable projects={result.items} statuses={statuses} />
          </div>
          <PaginationNav
            basePath="/dashboard/admin/projects"
            searchParams={params}
            page={result.page}
            totalPages={result.totalPages}
          />
        </>
      )}
    </div>
  );
}
