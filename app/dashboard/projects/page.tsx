import Link from "next/link";

import { Button, ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { DashboardProjectsTable } from "@/components/dashboard/dashboard-projects-table";
import { REVIEW_STATUS_LABELS } from "@/lib/constants";
import { requireUser } from "@/lib/auth";
import { getManageableProjects } from "@/lib/queries/projects";
import { getMyOrganizations } from "@/lib/queries/organizations";
import { cx } from "@/utils/cx";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

const STATUS_FILTERS = [
  { key: "all", label: "全部" },
  { key: "public", label: "已公开" },
  { key: "hidden", label: "未公开" },
  { key: "delisted", label: "已下架" },
  { key: "blocked", label: "已屏蔽" },
] as const;

function matchesStatus(statusKey: string, filter: string) {
  if (filter === "public") return ["normal", "recommended", "excellent"].includes(statusKey);
  if (filter === "all") return true;
  return statusKey === filter;
}

export default async function DashboardProjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser("/dashboard/projects");
  const params = await searchParams;
  const created = first(params.created);
  const q = (first(params.q) ?? "").trim().toLowerCase();
  const statusFilter = first(params.status) ?? "all";
  const ownerFilter = first(params.owner) ?? "all";
  const reviewFilter = first(params.review) ?? "all";

  const memberships = await getMyOrganizations(user.authId);
  const orgIds = memberships
    .map((membership) => membership.organization?.id)
    .filter((id): id is string => Boolean(id));

  const allProjects = await getManageableProjects(user.authId, orgIds);

  const projects = allProjects.filter((project) => {
    if (q && !`${project.name} ${project.short_id}`.toLowerCase().includes(q)) return false;
    if (!matchesStatus(project.status_key, statusFilter)) return false;
    if (reviewFilter !== "all" && project.review_status !== reviewFilter) return false;
    if (ownerFilter === "org" && !project.owner_organization_id) return false;
    if (ownerFilter === "user" && !project.owner_user_id) return false;
    return true;
  });

  const counts = {
    all: allProjects.length,
    public: allProjects.filter((project) =>
      ["normal", "recommended", "excellent"].includes(project.status_key),
    ).length,
    hidden: allProjects.filter((project) => project.status_key === "hidden").length,
    delisted: allProjects.filter((project) => project.status_key === "delisted").length,
    blocked: allProjects.filter((project) => project.status_key === "blocked").length,
  };

  const hasFilters = Boolean(
    q || statusFilter !== "all" || ownerFilter !== "all" || reviewFilter !== "all",
  );

  const reviewHref = (key: string) => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (ownerFilter !== "all") params.set("owner", ownerFilter);
    if (key !== "all") params.set("review", key);
    const query = params.toString();
    return query ? `/dashboard/projects?${query}` : "/dashboard/projects";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">项目</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            管理个人项目与你有权限的组织项目。
          </p>
        </div>
        <ButtonLink href="/dashboard/projects/new" size="small">
          发布项目
        </ButtonLink>
      </div>

      {created ? (
        <p className="rounded-2xl border border-status-lime-text/20 bg-status-lime-background px-4 py-3 text-body-2-regular text-status-lime-text">
          项目已创建，可以继续完善资料或查看公开页。
        </p>
      ) : null}

      <div className="space-y-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4">
        <form action="/dashboard/projects" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-sm">
            <Input
              name="q"
              defaultValue={first(params.q) ?? ""}
              placeholder="搜索名称或短 ID"
              aria-label="搜索项目"
            />
          </div>
          {statusFilter !== "all" ? <input type="hidden" name="status" value={statusFilter} /> : null}
          {ownerFilter !== "all" ? <input type="hidden" name="owner" value={ownerFilter} /> : null}
          {reviewFilter !== "all" ? <input type="hidden" name="review" value={reviewFilter} /> : null}
          <Button type="submit" size="small">
            搜索
          </Button>
          {hasFilters ? (
            <ButtonLink href="/dashboard/projects" variant="ghost" size="small">
              清除
            </ButtonLink>
          ) : null}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((item) => {
            const active = statusFilter === item.key;
            const href = item.key === "all" ? "/dashboard/projects" : `/dashboard/projects?status=${item.key}`;
            return (
              <Link
                key={item.key}
                href={href}
                className={cx(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-caption-1-medium",
                  active
                    ? "border-accent-500 bg-accent-500 text-text-white"
                    : "border-border-button-default text-text-secondary hover:border-border-button-hover",
                )}
              >
                {item.label}
                <span className="opacity-70">{counts[item.key]}</span>
              </Link>
            );
          })}
          <span className="mx-1 h-4 w-px bg-separator-border" />
          {[
            { key: "all", label: "全部审查" },
            { key: "pending", label: REVIEW_STATUS_LABELS.pending },
            { key: "verified", label: REVIEW_STATUS_LABELS.verified },
            { key: "certified", label: REVIEW_STATUS_LABELS.certified },
          ].map((item) => (
            <Link
              key={item.key}
              href={reviewHref(item.key)}
              className={cx(
                "inline-flex items-center rounded-full border px-3 py-1 text-caption-1-medium",
                reviewFilter === item.key
                  ? "border-accent-500 bg-accent-500 text-text-white"
                  : "border-border-button-default text-text-secondary hover:border-border-button-hover",
              )}
            >
              {item.label}
            </Link>
          ))}
          <span className="mx-1 h-4 w-px bg-separator-border" />
          {[
            { key: "all", label: "全部归属" },
            { key: "user", label: "个人" },
            { key: "org", label: "组织" },
          ].map((item) => (
            <Link
              key={item.key}
              href={
                item.key === "all"
                  ? `/dashboard/projects${statusFilter !== "all" ? `?status=${statusFilter}` : ""}`
                  : `/dashboard/projects?owner=${item.key}${statusFilter !== "all" ? `&status=${statusFilter}` : ""}`
              }
              className={cx(
                "inline-flex items-center rounded-full border px-3 py-1 text-caption-1-medium",
                ownerFilter === item.key
                  ? "border-accent-500 bg-accent-500 text-text-white"
                  : "border-border-button-default text-text-secondary hover:border-border-button-hover",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-10 text-center">
          <p className="text-title-3-semibold text-text-primary">
            {hasFilters ? "没有匹配的项目" : "还没有可管理的项目"}
          </p>
          <p className="mt-2 text-body-2-regular text-text-tertiary">
            {hasFilters
              ? "换一个关键词或清除筛选条件。"
              : "通过开发者认证后，可以发布个人项目或以组织身份发布项目。"}
          </p>
          {hasFilters ? (
            <ButtonLink href="/dashboard/projects" variant="secondary" size="small" className="mt-4">
              清除筛选
            </ButtonLink>
          ) : (
            <ButtonLink href="/dashboard/projects/new" size="small" className="mt-4">
              发布第一个项目
            </ButtonLink>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
          <DashboardProjectsTable projects={projects} />
        </div>
      )}
    </div>
  );
}
