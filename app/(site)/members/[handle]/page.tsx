import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RiExternalLinkLine } from "@remixicon/react";

import { Avatar } from "@/components/base/avatar/avatar";
import { StatusChip } from "@/components/ui/status-chip";
import { ProjectCard } from "@/components/projects/project-card";
import { ROLE_CHIP, ROLE_LABELS } from "@/lib/constants";
import { formatDate, initials } from "@/lib/format";
import { getMemberByHandle, getMemberOrganizations } from "@/lib/queries/members";
import { getProjectList } from "@/lib/queries/projects";
import { excerpt } from "@/lib/text";
import type { ProfileLink } from "@/lib/types";

type Params = { handle: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { handle } = await params;
  const profile = await getMemberByHandle(handle).catch(() => null);
  if (!profile) return { title: "开发者未找到" };
  return {
    title: profile.display_name,
    description: profile.bio ? excerpt(profile.bio, 160) : undefined,
  };
}

function safeLinks(links: ProfileLink[] | null): ProfileLink[] {
  if (!Array.isArray(links)) return [];
  return links.filter(
    (link) => typeof link?.url === "string" && /^https?:\/\//i.test(link.url) && link.url.length <= 500,
  );
}

export default async function MemberDetailPage({ params }: { params: Promise<Params> }) {
  const { handle } = await params;
  const profile = await getMemberByHandle(handle);
  if (!profile) notFound();

  const [organizations, projects] = await Promise.all([
    getMemberOrganizations(profile.id),
    getProjectList({ ownerUserId: profile.id, pageSize: 12 }),
  ]);

  const links = safeLinks(profile.links);

  return (
    <div>
      <section className="border-b border-separator-border bg-background-primary-default">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="flex flex-wrap items-start gap-5">
            <Avatar
              size="lg"
              src={profile.avatar_url ?? undefined}
              initials={initials(profile.display_name)}
              alt={profile.display_name}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip label={ROLE_LABELS[profile.role]} tone={ROLE_CHIP[profile.role]} variant="bold" />
                {organizations.length > 0 ? (
                  <span className="text-caption-1-regular text-text-tertiary">
                    {organizations.length} 个组织成员身份
                  </span>
                ) : null}
              </div>
              <h1 className="mt-2 text-title-1-semibold text-text-primary">{profile.display_name}</h1>
              <p className="mt-1 text-body-regular text-text-tertiary">@{profile.handle}</p>
              <p className="mt-2 text-caption-1-regular text-text-tertiary">
                加入于 {formatDate(profile.created_at)}
              </p>
            </div>
          </div>

          {profile.bio ? (
            <p className="mt-8 max-w-3xl whitespace-pre-line text-body-regular leading-relaxed text-text-secondary">
              {profile.bio}
            </p>
          ) : null}

          {links.length > 0 ? (
            <ul className="mt-5 flex flex-wrap gap-2">
              {links.map((link) => (
                <li key={`${link.label}-${link.url}`}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="nofollow ugc noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border-button-default px-3 py-1 text-caption-1-medium text-text-secondary hover:border-border-button-hover hover:text-text-primary"
                  >
                    {link.label || link.url}
                    <RiExternalLinkLine className="size-3.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <h2 className="text-title-2-semibold text-text-primary">公开项目</h2>
            {projects.items.length > 0 ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {projects.items.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-2xl border border-dashed border-border-button-default p-6 text-body-2-regular text-text-tertiary">
                这位开发者还没有公开项目。
              </p>
            )}
          </div>

          <aside>
            <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <h2 className="text-title-3-semibold text-text-primary">所属组织</h2>
              {organizations.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {organizations.map((organization) => (
                    <li key={organization.id}>
                      <Link
                        href={`/organizations/${organization.slug}`}
                        className="text-body-2-regular text-text-secondary hover:text-accent-500"
                      >
                        {organization.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-body-2-regular text-text-tertiary">暂未加入组织。</p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
