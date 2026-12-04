import Link from "next/link";

import { ButtonLink } from "@/components/base/buttons/button";
import { requireAdmin } from "@/lib/auth";
import { getAdminCounts, getAdminApplications, getAllOrganizations } from "@/lib/queries/admin";

export default async function AdminHomePage() {
  await requireAdmin();

  const [counts, applications, organizations] = await Promise.all([
    getAdminCounts(),
    getAdminApplications(),
    getAllOrganizations(),
  ]);

  const pendingApplications = applications.filter((application) => application.status === "pending");
  const pendingOrganizations = organizations.filter((organization) => organization.status === "pending");

  const cards = [
    {
      label: "待审核开发者",
      value: counts.pendingApplications,
      href: "/dashboard/admin/users?tab=applications",
    },
    {
      label: "待审核组织",
      value: counts.pendingOrganizations,
      href: "/dashboard/admin/organizations",
    },
    {
      label: "待处理认领",
      value: counts.pendingClaims,
      href: "/dashboard/admin/projects?tab=claims",
    },
    {
      label: "待审查项目",
      value: counts.pendingProjectReviews,
      href: "/dashboard/admin/projects?review=pending",
    },
    {
      label: "被屏蔽项目",
      value: counts.blockedProjects,
      href: "/dashboard/admin/projects?status=blocked",
    },
    {
      label: "注册账号",
      value: counts.users,
      href: "/dashboard/admin/users",
    },
    {
      label: "评优活动",
      value: counts.awards,
      href: "/dashboard/admin/awards",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">管理后台</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          审核成员与组织、处理项目状态、维护字典与公告。
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-2xl border border-border-button-default bg-background-primary-default p-5 transition-colors hover:border-border-button-hover"
          >
            <p className="text-caption-1-regular text-text-tertiary">{card.label}</p>
            <p className="mt-1 text-title-2-semibold text-text-primary">{card.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-title-3-semibold text-text-primary">待审核开发者</h2>
            <ButtonLink href="/dashboard/admin/users?tab=applications" variant="ghost" size="small">
              全部
            </ButtonLink>
          </div>
          {pendingApplications.length === 0 ? (
            <p className="mt-3 text-body-2-regular text-text-tertiary">没有待审核申请。</p>
          ) : (
            <ul className="mt-3 divide-y divide-separator-border">
              {pendingApplications.slice(0, 5).map((application) => (
                <li key={application.id} className="py-3">
                  <p className="text-body-medium text-text-primary">
                    {application.profile?.display_name ?? "未知用户"}
                  </p>
                  <p className="line-clamp-2 text-caption-1-regular text-text-tertiary">
                    {application.statement}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-title-3-semibold text-text-primary">待审核组织</h2>
            <ButtonLink href="/dashboard/admin/organizations" variant="ghost" size="small">
              全部
            </ButtonLink>
          </div>
          {pendingOrganizations.length === 0 ? (
            <p className="mt-3 text-body-2-regular text-text-tertiary">没有待审核组织。</p>
          ) : (
            <ul className="mt-3 divide-y divide-separator-border">
              {pendingOrganizations.slice(0, 5).map((organization) => (
                <li key={organization.id} className="py-3">
                  <p className="text-body-medium text-text-primary">{organization.name}</p>
                  <p className="line-clamp-2 text-caption-1-regular text-text-tertiary">
                    {organization.description}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
