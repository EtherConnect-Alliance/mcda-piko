/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RiExternalLinkLine, RiPencilLine } from "@remixicon/react";

import { Chip } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import { Carousel, CarouselItem } from "@/components/base/carousel/carousel";
import { StatusChip } from "@/components/ui/status-chip";
import { ClaimPanel } from "@/components/claims/claim-panel";
import { ProjectReadme } from "@/components/projects/project-readme";
import { OPEN_SOURCE_CHIP, OPEN_SOURCE_LABELS, REVIEW_PENDING_NOTICE, REVIEW_STATUS_CHIP, REVIEW_STATUS_LABELS } from "@/lib/constants";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { formatDateTime, initials } from "@/lib/format";
import { getMyOrganizations } from "@/lib/queries/organizations";
import { hasPendingClaimApplication } from "@/lib/queries/claims";
import { getProjectByShortId, getProjectMaintainers } from "@/lib/queries/projects";
import { excerpt } from "@/lib/text";

type Params = { shortId: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { shortId } = await params;
  const project = await getProjectByShortId(shortId).catch(() => null);
  if (!project) return { title: "项目未找到" };

  return {
    title: project.name,
    description: excerpt(project.readme, 160),
    openGraph: {
      title: project.name,
      description: excerpt(project.readme, 160),
      images: project.cover_url ? [project.cover_url] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: { params: Promise<Params> }) {
  const { shortId } = await params;
  const project = await getProjectByShortId(shortId);

  if (!project) notFound();

  const user = await getCurrentUser();
  const maintainers = await getProjectMaintainers(project.id);
  let canManage = isAdmin(user);

  if (user && !canManage) {
    if (project.owner_user_id === user.authId) {
      canManage = true;
    } else if (project.primary_owner_user_id === user.authId) {
      canManage = true;
    } else if (maintainers.some((maintainer) => maintainer.user_id === user.authId)) {
      canManage = true;
    } else if (project.owner_organization_id) {
      const memberships = await getMyOrganizations(user.authId);
      canManage = memberships.some(
        (membership) =>
          membership.organization?.id === project.owner_organization_id &&
          (membership.role === "founder" || membership.role === "admin"),
      );
    }
  }

  const claimTargetType = project.claimable
    ? "project"
    : project.owner_org?.claimable
      ? "organization"
      : null;
  const claimTargetId = claimTargetType === "project"
    ? project.id
    : claimTargetType === "organization"
      ? (project.owner_org?.id ?? null)
      : null;
  const hasPendingClaim = user && claimTargetType && claimTargetId
    ? await hasPendingClaimApplication(claimTargetType, claimTargetId, user.authId)
    : false;

  const statusKey = project.status?.key ?? "normal";
  const publisher = project.owner_org
    ? {
        name: project.owner_org.name,
        href: `/organizations/${project.owner_org.slug}`,
        icon: project.owner_org.icon_url,
      }
    : project.primary_owner
      ? {
          name: project.primary_owner.display_name,
          href: `/members/${project.primary_owner.handle}`,
          icon: project.primary_owner.avatar_url,
        }
      : project.owner_user
        ? {
            name: project.owner_user.display_name,
            href: `/members/${project.owner_user.handle}`,
            icon: project.owner_user.avatar_url,
          }
        : null;
  const maintainer = project.primary_owner ?? project.owner_user;
  const maintainerName = maintainer?.display_name ?? project.owner_org?.name ?? "待认领";
  const maintainerHref = maintainer
    ? `/members/${maintainer.handle}`
    : project.owner_org
      ? `/organizations/${project.owner_org.slug}`
      : null;
  const maintainerIcon = maintainer?.avatar_url ?? project.owner_org?.icon_url ?? null;

  return (
    <div>
      <section className="border-b border-separator-border bg-background-primary-default">
        {project.cover_url ? (
          <div className="relative h-40 w-full overflow-hidden bg-background-secondary-default sm:h-60">
            <img
              src={project.cover_url}
              alt=""
              className="size-full object-cover"
              loading="eager"
              decoding="async"
            />
          </div>
        ) : null}

        <div className="mx-auto max-w-7xl px-6 pb-8">
          <div className={project.cover_url ? "pt-6" : "pt-8"}>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
              <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default text-title-1-semibold text-text-tertiary shadow-card">
                {project.icon_url ? (
                  <img src={project.icon_url} alt="" className="size-full object-cover" />
                ) : (
                  initials(project.name)
                )}
              </span>

              <div className="min-w-0 flex-1 lg:pt-1">
                <h1 className="text-title-1-semibold text-text-primary">{project.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {project.status ? (
                    <StatusChip label={project.status.label} tone={project.status.tone} variant="bold" />
                  ) : null}
                  <StatusChip
                    label={REVIEW_STATUS_LABELS[project.review_status]}
                    tone={REVIEW_STATUS_CHIP[project.review_status]}
                    variant="bold"
                  />
                  {project.type ? <Chip color="neutral">{project.type.label}</Chip> : null}
                  <Chip color={OPEN_SOURCE_CHIP[project.open_source]}>
                    {OPEN_SOURCE_LABELS[project.open_source]}
                  </Chip>
                </div>
                <p className="mt-2 text-caption-1-regular text-text-tertiary">
                  {project.claimable ? (
                    "尚未绑定维护者"
                  ) : (
                    <>
                      由{" "}
                      {publisher?.href ? (
                        <Link href={publisher.href} className="text-accent-500 hover:underline">
                          {publisher.name}
                        </Link>
                      ) : (
                        publisher?.name ?? "待认领"
                      )}{" "}
                      发布
                    </>
                  )}{" "}
                  · 更新于 {formatDateTime(project.updated_at)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:pt-1">
                {canManage ? (
                  <ButtonLink
                    href={`/dashboard/projects/${project.id}/edit`}
                    variant="secondary"
                    size="small"
                    leadingIcon={RiPencilLine}
                  >
                    管理
                  </ButtonLink>
                ) : null}
                <ButtonLink
                  href={project.website_url}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                  size="small"
                  trailingIcon={RiExternalLinkLine}
                >
                  访问官网
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-8 sm:py-10">
        {project.review_status === "pending" ? (
          <div className="mb-6 rounded-2xl border border-status-yellow-text/30 bg-status-yellow-background px-4 py-3 text-body-2-regular leading-relaxed text-status-yellow-text">
            {REVIEW_PENDING_NOTICE}
          </div>
        ) : null}
        {statusKey === "delisted" ? (
          <div className="mb-6 rounded-2xl border border-status-yellow-text/30 bg-status-yellow-background px-4 py-3 text-body-2-regular text-status-yellow-text">
            该项目已由作者下架，目录中不再展示，详情页仅作留档。
          </div>
        ) : null}
        {canManage && (statusKey === "hidden" || statusKey === "blocked") ? (
          <div className="mb-6 rounded-2xl border border-status-rose-text/30 bg-status-rose-background px-4 py-3 text-body-2-regular text-status-rose-text">
            <p>
              当前状态为「{project.status?.label ?? statusKey}」，仅你与管理员可见。
              {project.status_key === "blocked" ? "该状态由管理员设置。" : ""}
            </p>
            {project.status_note ? <p className="mt-1">备注：{project.status_note}</p> : null}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6">
            {project.promo_images.length > 0 ? (
              <section aria-label="项目宣传图">
                <Carousel
                  aria-label="项目宣传图"
                  showArrows={project.promo_images.length > 1}
                  arrowPlacement="overlay"
                  showStepIndicator={project.promo_images.length > 1}
                >
                  {project.promo_images.map((image, index) => (
                    <CarouselItem key={`${image}-${index}`}>
                      <img
                        src={image}
                        alt={`${project.name}宣传图 ${index + 1}`}
                        className="aspect-video w-full rounded-2xl object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </CarouselItem>
                  ))}
                </Carousel>
              </section>
            ) : null}
            <ProjectReadme content={project.readme} />
          </div>

          <aside className="space-y-4">
            {claimTargetType && claimTargetId ? (
              <ClaimPanel
                displayType="project"
                targetType={claimTargetType}
                targetId={claimTargetId}
                targetName={claimTargetType === "organization" ? (project.owner_org?.name ?? "待认领组织") : project.name}
                detailPath={`/projects/${project.short_id}`}
                isLoggedIn={Boolean(user)}
                hasPendingApplication={hasPendingClaim}
                boundOrganizationName={!project.claimable ? project.owner_org?.name : undefined}
                boundOrganizationHref={!project.claimable && project.owner_org ? `/organizations/${project.owner_org.slug}` : undefined}
              />
            ) : null}
            <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <h2 className="text-title-3-semibold text-text-primary">维护者</h2>
              <div className="mt-3 flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-background-secondary-default text-caption-1-semibold text-text-tertiary">
                  {maintainerIcon ? (
                    <img src={maintainerIcon} alt="" className="size-full object-cover" loading="lazy" />
                  ) : (
                    initials(maintainerName)
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-body-medium text-text-primary">
                    {maintainerHref ? (
                      <Link href={maintainerHref} className="hover:text-accent-500">
                        {maintainerName}
                      </Link>
                    ) : (
                      maintainerName
                    )}
                  </p>
                  <p className="text-caption-2-regular text-text-tertiary">
                    {project.claimable
                      ? "尚未绑定账户"
                      : project.owner_org
                        ? "主拥有人 · 组织项目"
                        : "个人项目"}
                  </p>
                </div>
              </div>
              {project.owner_org ? (
                <p className="mt-3 text-caption-2-regular text-text-tertiary">
                  所属组织：
                  <Link
                    href={`/organizations/${project.owner_org.slug}`}
                    className="text-accent-500 hover:underline"
                  >
                    {project.owner_org.name}
                  </Link>
                </p>
              ) : null}
              {maintainers.length > 0 ? (
                <div className="mt-3 border-t border-separator-border pt-3">
                  <p className="text-caption-2-regular text-text-tertiary">协作维护者</p>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {maintainers.map((maintainer) =>
                      maintainer.profile ? (
                        <li key={maintainer.user_id}>
                          <Link
                            href={`/members/${maintainer.profile.handle}`}
                            className="inline-flex items-center gap-1 rounded-full bg-background-secondary-default px-2 py-0.5 text-caption-2-medium text-text-secondary hover:text-accent-500"
                          >
                            {maintainer.profile.display_name}
                          </Link>
                        </li>
                      ) : null,
                    )}
                  </ul>
                </div>
              ) : null}
              <p className="mt-3 text-caption-2-regular leading-relaxed text-text-tertiary">
                {project.claimable
                  ? "认领审核通过后，申请人将成为项目维护者。"
                  : "项目由维护者独立运营，相关问题请联系作者。"}
              </p>
            </div>
            
            <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <h2 className="text-title-3-semibold text-text-primary">项目信息</h2>
              <dl className="mt-4 space-y-3 text-body-2-regular">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">类型</dt>
                  <dd className="text-end text-text-primary">{project.type?.label ?? "—"}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">开源状态</dt>
                  <dd className="text-end text-text-primary">{OPEN_SOURCE_LABELS[project.open_source]}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">协议</dt>
                  <dd className="text-end text-text-primary">{project.license}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">审查状态</dt>
                  <dd>
                    <StatusChip
                      label={REVIEW_STATUS_LABELS[project.review_status]}
                      tone={REVIEW_STATUS_CHIP[project.review_status]}
                    />
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">首次发布</dt>
                  <dd className="text-end text-text-primary">{formatDateTime(project.published_at)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">最近更新</dt>
                  <dd className="text-end text-text-primary">{formatDateTime(project.updated_at)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-text-tertiary">版权信息</dt>
                  <dd className="max-w-44 text-end text-text-primary">{project.copyright_text}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <h2 className="text-title-3-semibold text-text-primary">链接与协议</h2>
              <ul className="mt-3 grid gap-2">
                <li>
                  <ButtonLink
                    href={project.website_url}
                    target="_blank"
                    rel="nofollow ugc noopener noreferrer"
                    variant="secondary"
                    size="small"
                    trailingIcon={RiExternalLinkLine}
                    className="w-full justify-between"
                  >
                    官方网站
                  </ButtonLink>
                </li>
                <li>
                  <ButtonLink
                    href={project.docs_url}
                    target="_blank"
                    rel="nofollow ugc noopener noreferrer"
                    variant="secondary"
                    size="small"
                    trailingIcon={RiExternalLinkLine}
                    className="w-full justify-between"
                  >
                    项目文档
                  </ButtonLink>
                </li>
                <li>
                  <ButtonLink
                    href={project.privacy_url}
                    target="_blank"
                    rel="nofollow ugc noopener noreferrer"
                    variant="secondary"
                    size="small"
                    trailingIcon={RiExternalLinkLine}
                    className="w-full justify-between"
                  >
                    隐私协议
                  </ButtonLink>
                </li>
                <li>
                  <ButtonLink
                    href={project.terms_url}
                    target="_blank"
                    rel="nofollow ugc noopener noreferrer"
                    variant="secondary"
                    size="small"
                    trailingIcon={RiExternalLinkLine}
                    className="w-full justify-between"
                  >
                    用户协议
                  </ButtonLink>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
