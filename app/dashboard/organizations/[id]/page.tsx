import Link from "next/link";
import { notFound } from "next/navigation";
import { RiExternalLinkLine, RiTeamLine } from "@remixicon/react";

import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { InviteMemberForm } from "@/components/dashboard/invite-form";
import { UpdateOrganizationForm } from "@/components/dashboard/organization-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { StatusChip } from "@/components/ui/status-chip";
import { ORG_ROLE_LABELS, ORG_STATUS_CHIP, ORG_STATUS_LABELS } from "@/lib/constants";
import { formatDate, initials } from "@/lib/format";
import { isAdmin, requireUser } from "@/lib/auth";
import {
  getMyOrganizations,
  getOrganizationById,
  getOrganizationInvitations,
  getOrganizationMembers,
} from "@/lib/queries/organizations";
import { getManageableProjects } from "@/lib/queries/projects";
import {
  leaveOrganizationAction,
  removeMemberAction,
  resubmitOrganizationAction,
  revokeInvitationAction,
  updateMemberRoleAction,
} from "@/lib/actions/organizations";
import type { FormAction } from "@/lib/actions/helpers";

type Params = { id: string };
type SearchParams = Record<string, string | string[] | undefined>;

const resubmit = resubmitOrganizationAction as unknown as FormAction;
const leave = leaveOrganizationAction as unknown as FormAction;
const changeRole = updateMemberRoleAction as unknown as FormAction;
const removeMember = removeMemberAction as unknown as FormAction;
const revoke = revokeInvitationAction as unknown as FormAction;

const TAB_KEYS = ["overview", "members", "invitations", "projects", "settings"] as const;
type TabKey = (typeof TAB_KEYS)[number];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ManageOrganizationPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const search = await searchParams;
  const requestedTab = first(search.tab) ?? "overview";
  const tab: TabKey = (TAB_KEYS as readonly string[]).includes(requestedTab)
    ? (requestedTab as TabKey)
    : "overview";

  const user = await requireUser(`/dashboard/organizations/${id}`);
  const organization = await getOrganizationById(id);
  if (!organization) notFound();

  const memberships = await getMyOrganizations(user.authId);
  const membership = memberships.find((item) => item.organization?.id === id);
  const admin = isAdmin(user);
  if (!membership && !admin) notFound();

  const canManage = admin || membership?.role === "founder" || membership?.role === "admin";

  const [members, invitations, allProjects] = await Promise.all([
    getOrganizationMembers(id),
    canManage ? getOrganizationInvitations(id) : Promise.resolve([]),
    getManageableProjects(
      user.authId,
      memberships
        .map((item) => item.organization?.id)
        .filter((orgId): orgId is string => Boolean(orgId)),
    ),
  ]);

  const projects = allProjects.filter((project) => project.owner_organization_id === id);
  const tabs = [
    { key: "overview", label: "概览" },
    { key: "members", label: "成员", count: members.length },
    { key: "invitations", label: "邀请", count: invitations.filter((item) => item.status === "pending").length },
    { key: "projects", label: "项目", count: projects.length },
    ...(canManage ? [{ key: "settings", label: "设置" }] : []),
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border-button-default bg-background-secondary-default text-title-3-semibold text-text-tertiary">
              {organization.icon_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={organization.icon_url} alt="" className="size-full object-cover" />
              ) : (
                initials(organization.name)
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-title-1-semibold text-text-primary">
                  {organization.name}
                </h1>
                <StatusChip
                  label={ORG_STATUS_LABELS[organization.status]}
                  tone={ORG_STATUS_CHIP[organization.status]}
                  variant="bold"
                />
                {membership ? (
                  <Chip variant="caption" color="blue">
                    {ORG_ROLE_LABELS[membership.role]}
                  </Chip>
                ) : null}
              </div>
              <p className="mt-1 text-caption-1-regular text-text-tertiary">
                {organization.slug} · 创建于 {formatDate(organization.created_at)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {organization.status === "active" ? (
              <ButtonLink
                href={`/organizations/${organization.slug}`}
                variant="secondary"
                size="small"
                trailingIcon={RiExternalLinkLine}
              >
                公开页
              </ButtonLink>
            ) : null}
            <ButtonLink href={`/dashboard/projects/new?org=${organization.id}`} size="small">
              发布项目
            </ButtonLink>
          </div>
        </div>
      </div>

      <SectionTabs
        ariaLabel="组织管理"
        tabs={tabs.map((item) => ({
          href: `/dashboard/organizations/${id}?tab=${item.key}`,
          label: item.label,
          active: item.key === tab,
          count: item.count,
        }))}
      />

      {tab === "overview" ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            {organization.status === "pending" ? (
              <p className="rounded-2xl border border-status-yellow-text/25 bg-status-yellow-background px-4 py-3 text-body-2-regular text-status-yellow-text">
                组织正在等待管理员审核。审核通过前不会出现在公开目录，也不能以组织身份发布公开项目。
              </p>
            ) : null}
            {organization.status === "rejected" ? (
              <p className="rounded-2xl border border-status-rose-text/25 bg-status-rose-background px-4 py-3 text-body-2-regular text-status-rose-text">
                组织申请未通过。
                {organization.review_note ? ` 审核意见：${organization.review_note}` : ""}
                {canManage ? " 可以到「设置」修改后重新提交。" : ""}
              </p>
            ) : null}
            {organization.status === "suspended" ? (
              <p className="rounded-2xl border border-status-rose-text/25 bg-status-rose-background px-4 py-3 text-body-2-regular text-status-rose-text">
                组织已被停用，相关公开内容不可见。请联系联盟管理员。
              </p>
            ) : null}

            <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 sm:p-6">
              <h2 className="text-title-3-semibold text-text-primary">关于组织</h2>
              <p className="mt-2 whitespace-pre-line text-body-2-regular leading-relaxed text-text-secondary">
                {organization.description || "还没有填写组织简介。"}
              </p>
              <dl className="mt-4 grid gap-3 border-t border-separator-border pt-4 text-body-2-regular sm:grid-cols-2">
                <div>
                  <dt className="text-text-tertiary">成员</dt>
                  <dd className="text-text-primary">{members.length}</dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">项目</dt>
                  <dd className="text-text-primary">{projects.length}</dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">官网</dt>
                  <dd className="truncate text-text-primary">
                    {organization.website_url ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">联系</dt>
                  <dd className="truncate text-text-primary">{organization.contact ?? "—"}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-3xl border border-border-button-default bg-background-secondary-default p-5">
              <h2 className="text-title-3-semibold text-text-primary">最近项目</h2>
              {projects.length > 0 ? (
                <ul className="mt-3 divide-y divide-separator-border">
                  {projects.slice(0, 5).map((project) => (
                    <li key={project.id} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/dashboard/projects/${project.id}/edit`}
                          className="truncate text-body-2-medium text-text-primary hover:text-accent-500"
                        >
                          {project.name}
                        </Link>
                        <p className="text-caption-2-regular text-text-tertiary">
                          {project.short_id}
                        </p>
                      </div>
                      {project.status ? (
                        <StatusChip label={project.status.label} tone={project.status.tone} />
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-body-2-regular text-text-tertiary">还没有组织项目。</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <h2 className="text-title-3-semibold text-text-primary">快捷操作</h2>
              <div className="mt-3 flex flex-col gap-2">
                <Link
                  href={`/dashboard/organizations/${id}?tab=members`}
                  className="rounded-xl border border-border-button-default px-3 py-2 text-body-2-medium text-text-secondary hover:border-border-button-hover hover:text-text-primary"
                >
                  邀请开发者
                </Link>
                <Link
                  href={`/dashboard/organizations/${id}?tab=projects`}
                  className="rounded-xl border border-border-button-default px-3 py-2 text-body-2-medium text-text-secondary hover:border-border-button-hover hover:text-text-primary"
                >
                  管理组织项目
                </Link>
                {canManage ? (
                  <Link
                    href={`/dashboard/organizations/${id}?tab=settings`}
                    className="rounded-xl border border-border-button-default px-3 py-2 text-body-2-medium text-text-secondary hover:border-border-button-hover hover:text-text-primary"
                  >
                    编辑组织资料
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "members" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-title-2-semibold text-text-primary">成员</h2>
              <p className="mt-1 text-caption-1-regular text-text-tertiary">
                只有已认证开发者可以被邀请；创始人不可被移除或降级。
              </p>
            </div>
            {membership && membership.role !== "founder" ? (
              <form action={leave}>
                <input type="hidden" name="organizationId" value={organization.id} />
                <SubmitButton size="small" variant="ghost">
                  退出组织
                </SubmitButton>
              </form>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
            <ul className="divide-y divide-separator-border">
              {members.map((member) => (
                <li
                  key={`${member.role}-${member.profile?.id ?? "unknown"}`}
                  className="flex flex-wrap items-center gap-3 p-4"
                >
                  <Avatar
                    size="md"
                    src={member.profile?.avatar_url ?? undefined}
                    initials={initials(member.profile?.display_name ?? "成员")}
                    alt={member.profile?.display_name ?? "成员"}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body-medium text-text-primary">
                      {member.profile?.handle ? (
                        <Link
                          href={`/members/${member.profile.handle}`}
                          className="hover:text-accent-500"
                        >
                          {member.profile.display_name}
                        </Link>
                      ) : (
                        "已停用成员"
                      )}
                    </p>
                    <p className="truncate text-caption-2-regular text-text-tertiary">
                      {member.profile?.handle ? `@${member.profile.handle}` : "—"}
                    </p>
                  </div>
                  <StatusChip
                    label={ORG_ROLE_LABELS[member.role]}
                    tone={
                      member.role === "founder"
                        ? "purple"
                        : member.role === "admin"
                          ? "blue"
                          : "neutral"
                    }
                  />
                  {canManage && member.role !== "founder" && member.profile ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <form action={changeRole}>
                        <input type="hidden" name="organizationId" value={organization.id} />
                        <input type="hidden" name="userId" value={member.profile.id} />
                        <input
                          type="hidden"
                          name="role"
                          value={member.role === "admin" ? "member" : "admin"}
                        />
                        <SubmitButton size="small" variant="ghost">
                          {member.role === "admin" ? "降为成员" : "设为管理员"}
                        </SubmitButton>
                      </form>
                      <form action={removeMember}>
                        <input type="hidden" name="organizationId" value={organization.id} />
                        <input type="hidden" name="userId" value={member.profile.id} />
                        <SubmitButton size="small" variant="ghost">
                          移除
                        </SubmitButton>
                      </form>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          {canManage ? <InviteMemberForm organizationId={organization.id} /> : null}
        </div>
      ) : null}

      {tab === "invitations" ? (
        <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
          <h2 className="text-title-2-semibold text-text-primary">邀请记录</h2>
          {invitations.length === 0 ? (
            <p className="mt-3 text-body-2-regular text-text-tertiary">还没有邀请记录。</p>
          ) : (
            <ul className="mt-3 divide-y divide-separator-border">
              {invitations.map((invitation) => (
                <li key={invitation.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-body-2-regular text-text-primary">
                      邀请 @{invitation.invitee?.handle ?? "unknown"} · 角色{" "}
                      {ORG_ROLE_LABELS[invitation.role]}
                    </p>
                    <p className="text-caption-2-regular text-text-tertiary">
                      状态：{invitation.status} · 创建于 {formatDate(invitation.created_at)}
                    </p>
                  </div>
                  {invitation.status === "pending" ? (
                    <form action={revoke}>
                      <input type="hidden" name="invitationId" value={invitation.id} />
                      <SubmitButton size="small" variant="ghost">
                        撤回
                      </SubmitButton>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {tab === "projects" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-title-2-semibold text-text-primary">组织项目</h2>
              <p className="mt-1 text-caption-1-regular text-text-tertiary">
                以组织身份发布的项目会显示在组织公开页。
              </p>
            </div>
            <ButtonLink href={`/dashboard/projects/new?org=${organization.id}`} size="small">
              发布项目
            </ButtonLink>
          </div>
          {projects.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
              还没有以组织身份发布的项目。
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
              <ul className="divide-y divide-separator-border">
                {projects.map((project) => (
                  <li key={project.id} className="flex flex-wrap items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/dashboard/projects/${project.id}/edit`}
                        className="truncate text-body-medium text-text-primary hover:text-accent-500"
                      >
                        {project.name}
                      </Link>
                      <p className="text-caption-2-regular text-text-tertiary">
                        {project.short_id}
                      </p>
                    </div>
                    {project.status ? (
                      <StatusChip label={project.status.label} tone={project.status.tone} />
                    ) : null}
                    <ButtonLink
                      href={`/projects/${project.short_id}`}
                      variant="ghost"
                      size="small"
                    >
                      查看
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}

      {tab === "settings" && canManage ? (
        <div className="space-y-4">
          {organization.status === "rejected" ? (
            <div className="rounded-2xl border border-status-rose-text/25 bg-status-rose-background px-4 py-3 text-body-2-regular text-status-rose-text">
              <p>
                申请未通过。
                {organization.review_note ? ` 审核意见：${organization.review_note}` : ""}
              </p>
              <form action={resubmit} className="mt-3">
                <input type="hidden" name="organizationId" value={organization.id} />
                <SubmitButton size="small" variant="secondary">
                  重新提交审核
                </SubmitButton>
              </form>
            </div>
          ) : null}
          <UpdateOrganizationForm organization={organization} />
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-button-default bg-background-secondary-default p-5">
            <div>
              <h2 className="text-title-3-semibold text-text-primary">
                <RiTeamLine className="me-1 inline size-4" aria-hidden />
                成员身份
              </h2>
              <p className="mt-1 text-caption-1-regular text-text-tertiary">
                退出后需要重新接受邀请才能加入。
              </p>
            </div>
            {membership && membership.role !== "founder" ? (
              <form action={leave}>
                <input type="hidden" name="organizationId" value={organization.id} />
                <SubmitButton size="small" variant="secondary">
                  退出组织
                </SubmitButton>
              </form>
            ) : (
              <p className="text-caption-2-regular text-text-tertiary">创始人不可以退出组织。</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
