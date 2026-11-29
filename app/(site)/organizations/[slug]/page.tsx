/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RiExternalLinkLine, RiPencilLine, RiTeamLine } from "@remixicon/react";

import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import { ProjectCard } from "@/components/projects/project-card";
import { ClaimPanel } from "@/components/claims/claim-panel";
import { StatusChip } from "@/components/ui/status-chip";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { ORG_ROLE_LABELS, ORG_STATUS_CHIP, ORG_STATUS_LABELS } from "@/lib/constants";
import { formatDate, initials } from "@/lib/format";
import { getOrganizationBySlug, getOrganizationMembers, getMyOrganizations } from "@/lib/queries/organizations";
import { hasPendingClaimApplication } from "@/lib/queries/claims";
import { getProjectList } from "@/lib/queries/projects";
import { excerpt } from "@/lib/text";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const organization = await getOrganizationBySlug(slug).catch(() => null);
  if (!organization) return { title: "组织未找到" };
  return {
    title: organization.name,
    description: organization.description ? excerpt(organization.description, 160) : undefined,
  };
}

export default async function OrganizationDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const organization = await getOrganizationBySlug(slug);
  if (!organization) notFound();

  const [members, projects, user] = await Promise.all([
    getOrganizationMembers(organization.id),
    getProjectList({ organizationId: organization.id, pageSize: 12 }),
    getCurrentUser(),
  ]);

  let canManage = isAdmin(user);
  if (user && !canManage) {
    const memberships = await getMyOrganizations(user.authId);
    canManage = memberships.some(
      (membership) =>
        membership.organization?.id === organization.id &&
        (membership.role === "founder" || membership.role === "admin"),
    );
  }

  const hasPendingClaim = organization.claimable && user
    ? await hasPendingClaimApplication("organization", organization.id, user.authId)
    : false;

  return (
    <div>
      <section className="border-b border-separator-border bg-background-primary-default">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="flex flex-wrap items-start gap-5">
            <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-3xl border border-border-button-default bg-background-secondary-default text-title-1-semibold text-text-tertiary">
              {organization.icon_url ? (
                <img src={organization.icon_url} alt="" className="size-full object-cover" />
              ) : (
                initials(organization.name)
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip
                  label={ORG_STATUS_LABELS[organization.status]}
                  tone={ORG_STATUS_CHIP[organization.status]}
                  variant="bold"
                />
                <Chip color="neutral">组织</Chip>
              </div>
              <h1 className="mt-2 text-title-1-semibold text-text-primary">{organization.name}</h1>
              {organization.short_name ? (
                <p className="mt-1 text-body-regular text-text-tertiary">{organization.short_name}</p>
              ) : null}
              <p className="mt-2 text-caption-1-regular text-text-tertiary">
                创建于 {formatDate(organization.created_at)} · {members.length} 位成员
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canManage ? (
                <ButtonLink
                  href={`/dashboard/organizations/${organization.id}`}
                  variant="secondary"
                  size="small"
                  leadingIcon={RiPencilLine}
                >
                  管理组织
                </ButtonLink>
              ) : null}
              {organization.website_url ? (
                <ButtonLink
                  href={organization.website_url}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                  size="small"
                  trailingIcon={RiExternalLinkLine}
                >
                  官网
                </ButtonLink>
              ) : null}
            </div>
          </div>

          {organization.description ? (
            <p className="mt-8 max-w-3xl whitespace-pre-line text-body-regular leading-relaxed text-text-secondary">
              {organization.description}
            </p>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <h2 className="text-title-2-semibold text-text-primary">组织项目</h2>
            {projects.items.length > 0 ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {projects.items.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-2xl border border-dashed border-border-button-default p-6 text-body-2-regular text-text-tertiary">
                该组织还没有公开项目。
              </p>
            )}
          </div>

          <aside className="space-y-4">
            {organization.claimable ? (
              <ClaimPanel
                displayType="organization"
                targetType="organization"
                targetId={organization.id}
                targetName={organization.name}
                detailPath={`/organizations/${organization.slug}`}
                isLoggedIn={Boolean(user)}
                hasPendingApplication={hasPendingClaim}
              />
            ) : null}
            <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <h2 className="flex items-center gap-2 text-title-3-semibold text-text-primary">
                <RiTeamLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
                成员
              </h2>
              {members.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {members.map((member) => (
                    <li key={`${member.role}-${member.profile?.handle ?? "unknown"}`} className="flex items-center gap-3">
                      <Avatar
                        size="md"
                        src={member.profile?.avatar_url ?? undefined}
                        initials={initials(member.profile?.display_name ?? "成员")}
                        alt={member.profile?.display_name ?? "成员"}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-body-medium text-text-primary">
                          {member.profile?.handle ? (
                            <Link href={`/members/${member.profile.handle}`} className="hover:text-accent-500">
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
                      <StatusChip label={ORG_ROLE_LABELS[member.role]} tone={member.role === "founder" ? "purple" : member.role === "admin" ? "blue" : "neutral"} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-body-2-regular text-text-tertiary">
                  组织尚未认领，暂无成员。
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
