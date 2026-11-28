import Link from "next/link";
import {
  RiAddCircleLine,
  RiArrowRightLine,
  RiCheckLine,
  RiFileList3Line,
  RiInboxUnarchiveLine,
  RiShieldCheckLine,
  RiTeamLine,
  RiUser3Line,
} from "@remixicon/react";

import { ButtonLink } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { StatusChip } from "@/components/ui/status-chip";
import { EmptyState } from "@/components/ui/empty-state";
import {
  APPLICATION_STATUS_CHIP,
  APPLICATION_STATUS_LABELS,
  ORG_ROLE_LABELS,
  ROLE_CHIP,
  ROLE_LABELS,
} from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { isDeveloper, requireUser } from "@/lib/auth";
import { getDeveloperApplication } from "@/lib/queries/members";
import { getManageableProjects } from "@/lib/queries/projects";
import { getMyOrganizations, getPendingInvitations } from "@/lib/queries/organizations";

function StatCard({
  label,
  value,
  hint,
  href,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint: string;
  href: string;
  icon: typeof RiFileList3Line;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-border-button-default bg-background-primary-default p-5 transition-colors hover:border-border-button-hover hover:bg-background-secondary-default"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-caption-1-regular text-text-tertiary">{label}</p>
          <p className="mt-1 text-title-2-semibold text-text-primary">{value}</p>
          <p className="mt-1 truncate text-caption-2-regular text-text-tertiary">{hint}</p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-background-secondary-default text-foreground-icon-secondary group-hover:bg-background-primary-default">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}

export default async function DashboardHomePage() {
  const user = await requireUser("/dashboard");
  const verified = isDeveloper(user);

  const memberships = await getMyOrganizations(user.authId);
  const organizationIds = memberships
    .map((membership) => membership.organization?.id)
    .filter((id): id is string => Boolean(id));

  const [projects, application, invitations] = await Promise.all([
    getManageableProjects(user.authId, organizationIds),
    getDeveloperApplication(user.authId),
    getPendingInvitations(user.authId),
  ]);

  const hiddenProjects = projects.filter(
    (project) => project.status_key === "hidden" || project.status_key === "blocked",
  ).length;
  const pendingOrganizations = memberships.filter(
    (membership) => membership.organization?.status === "pending",
  ).length;

  const todos = [
    invitations.length > 0
      ? {
          key: "invitations",
          title: `${invitations.length} 条组织邀请`,
          description: "接受或拒绝后即可加入组织",
          href: "/dashboard/invitations",
        }
      : null,
    application?.status === "pending"
      ? {
          key: "verification",
          title: "开发者认证审核中",
          description: "通过后可以发布项目与创建组织",
          href: "/dashboard/account?tab=verification",
        }
      : !verified
        ? {
            key: "verification-cta",
            title: "尚未完成开发者认证",
            description: "完成认证后才能发布项目",
            href: "/dashboard/account?tab=verification",
          }
        : null,
    hiddenProjects > 0
      ? {
          key: "hidden",
          title: `${hiddenProjects} 个项目未公开`,
          description: "检查状态后决定是否公开",
          href: "/dashboard/projects?status=hidden",
        }
      : null,
    pendingOrganizations > 0
      ? {
          key: "org-pending",
          title: `${pendingOrganizations} 个组织等待审核`,
          description: "审核通过后组织主页才会公开",
          href: "/dashboard/organizations",
        }
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-caption-1-semibold uppercase tracking-wide text-accent-500">
            Dashboard
          </p>
          <h1 className="mt-1 text-title-1-semibold text-text-primary">工作台</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            欢迎回来，{user.profile.display_name}。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {verified ? (
            <ButtonLink href="/dashboard/projects/new" size="small" leadingIcon={RiAddCircleLine}>
              发布项目
            </ButtonLink>
          ) : (
            <ButtonLink
              href="/dashboard/account?tab=verification"
              size="small"
              leadingIcon={RiShieldCheckLine}
            >
              申请认证
            </ButtonLink>
          )}
          <ButtonLink
            href="/dashboard/account?tab=profile"
            variant="secondary"
            size="small"
            leadingIcon={RiUser3Line}
          >
            账号设置
          </ButtonLink>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="我的项目"
          value={projects.length}
          hint={projects.length > 0 ? "个人与组织项目" : "认证后可发布"}
          href="/dashboard/projects"
          icon={RiFileList3Line}
        />
        <StatCard
          label="我的组织"
          value={memberships.length}
          hint={`${memberships.filter((item) => item.role === "founder").length} 个由我创建`}
          href="/dashboard/organizations"
          icon={RiTeamLine}
        />
        <StatCard
          label="待处理"
          value={todos.length}
          hint={todos.length > 0 ? "有事项需要处理" : "暂无待办"}
          href={invitations.length > 0 ? "/dashboard/invitations" : "/dashboard/projects"}
          icon={RiInboxUnarchiveLine}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-title-3-semibold text-text-primary">最近项目</h2>
              <p className="mt-1 text-caption-1-regular text-text-tertiary">
                你与你有管理权限的组织项目
              </p>
            </div>
            <ButtonLink
              href="/dashboard/projects"
              variant="ghost"
              size="small"
              trailingIcon={RiArrowRightLine}
            >
              全部
            </ButtonLink>
          </div>

          {projects.length > 0 ? (
            <ul className="mt-4 divide-y divide-separator-border">
              {projects.slice(0, 5).map((project) => (
                <li
                  key={project.id}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/dashboard/projects/${project.id}/edit`}
                      className="block truncate text-body-medium text-text-primary hover:text-accent-500"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-0.5 truncate text-caption-2-regular text-text-tertiary">
                      {project.owner_org?.name ?? "个人项目"} · {formatDateTime(project.updated_at)}
                    </p>
                  </div>
                  {project.status ? (
                    <StatusChip label={project.status.label} tone={project.status.tone} />
                  ) : null}
                  <Link
                    href={`/projects/${project.short_id}`}
                    className="text-caption-1-medium text-accent-500 hover:underline"
                  >
                    查看
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="还没有项目"
                description={
                  verified
                    ? "发布第一个项目，让它出现在联盟目录。"
                    : "通过开发者认证后即可发布项目。"
                }
                action={
                  <ButtonLink
                    href={
                      verified ? "/dashboard/projects/new" : "/dashboard/account?tab=verification"
                    }
                    size="small"
                  >
                    {verified ? "发布项目" : "申请认证"}
                  </ButtonLink>
                }
              />
            </div>
          )}
        </section>

        <div className="space-y-4">
          <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title-3-semibold text-text-primary">待办</h2>
              {todos.length > 0 ? (
                <Chip variant="caption" color="yellow">
                  {todos.length}
                </Chip>
              ) : null}
            </div>
            {todos.length > 0 ? (
              <ul className="mt-3 space-y-1">
                {todos.map((item) =>
                  item ? (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        className="flex items-start gap-2 rounded-xl px-2 py-2 transition-colors hover:bg-background-secondary-default"
                      >
                        <span
                          className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent-500"
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-body-2-medium text-text-primary">
                            {item.title}
                          </span>
                          <span className="block text-caption-2-regular text-text-tertiary">
                            {item.description}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ) : null,
                )}
              </ul>
            ) : (
              <p className="mt-3 flex items-center gap-2 text-body-2-regular text-text-tertiary">
                <RiCheckLine className="size-4 text-accent-500" aria-hidden />
                当前没有需要处理的事项。
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title-3-semibold text-text-primary">账号</h2>
              <ButtonLink
                href="/dashboard/account?tab=profile"
                variant="ghost"
                size="small"
              >
                设置
              </ButtonLink>
            </div>
            <dl className="mt-3 space-y-2.5 text-body-2-regular">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-text-tertiary">角色</dt>
                <dd>
                  <StatusChip
                    label={ROLE_LABELS[user.profile.role]}
                    tone={ROLE_CHIP[user.profile.role]}
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-text-tertiary">认证</dt>
                <dd>
                  {application ? (
                    <Chip
                      variant="caption"
                      color={APPLICATION_STATUS_CHIP[application.status]}
                    >
                      {APPLICATION_STATUS_LABELS[application.status]}
                    </Chip>
                  ) : (
                    <span className="text-caption-1-regular text-text-tertiary">
                      {verified ? "已通过" : "未申请"}
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-text-tertiary">加入时间</dt>
                <dd className="text-text-primary">{formatDate(user.profile.created_at)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title-3-semibold text-text-primary">我的组织</h2>
              <ButtonLink
                href="/dashboard/organizations"
                variant="ghost"
                size="small"
                trailingIcon={RiArrowRightLine}
              >
                管理
              </ButtonLink>
            </div>
            {memberships.length > 0 ? (
              <ul className="mt-3 divide-y divide-separator-border">
                {memberships.slice(0, 3).map((membership) =>
                  membership.organization ? (
                    <li
                      key={membership.organization.id}
                      className="flex items-center gap-2 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/dashboard/organizations/${membership.organization.id}`}
                          className="block truncate text-body-2-medium text-text-primary hover:text-accent-500"
                        >
                          {membership.organization.name}
                        </Link>
                        <p className="text-caption-2-regular text-text-tertiary">
                          {ORG_ROLE_LABELS[membership.role]}
                        </p>
                      </div>
                      <Chip variant="caption" color="neutral">
                        {membership.organization.status === "active"
                          ? "正常"
                          : membership.organization.status === "pending"
                            ? "待审核"
                            : membership.organization.status === "rejected"
                              ? "未通过"
                              : "已停用"}
                      </Chip>
                    </li>
                  ) : null,
                )}
              </ul>
            ) : (
              <p className="mt-3 text-body-2-regular text-text-tertiary">
                还没有加入组织。
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
