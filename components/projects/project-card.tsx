/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

import { Chip } from "@/components/base/badges/chip";
import { StatusChip } from "@/components/ui/status-chip";
import { OPEN_SOURCE_CHIP, OPEN_SOURCE_LABELS, REVIEW_STATUS_CHIP, REVIEW_STATUS_LABELS } from "@/lib/constants";
import { initials } from "@/lib/format";
import { excerpt } from "@/lib/text";
import type { ProjectJoined } from "@/lib/types";

export function ProjectCard({ project }: { project: ProjectJoined }) {
  const maintainer = project.primary_owner ?? project.owner_user;
  const ownerName = project.owner_org?.name ?? maintainer?.display_name ?? "待认领";
  const ownerIcon = project.owner_org?.icon_url ?? maintainer?.avatar_url ?? null;

  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-5 transition-colors hover:border-border-button-hover hover:shadow-card">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border-button-default bg-background-secondary-default text-title-3-semibold text-text-tertiary">
          {project.icon_url ? (
            <img
              src={project.icon_url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            initials(project.name)
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-title-3-semibold text-text-primary">
            <Link
              href={`/projects/${project.short_id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-border-focus-ring"
            >
              {project.name}
            </Link>
          </h3>
          <p className="truncate text-caption-1-regular text-text-tertiary">{project.short_name}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusChip
            label={REVIEW_STATUS_LABELS[project.review_status]}
            tone={REVIEW_STATUS_CHIP[project.review_status]}
          />
          {project.status && project.status.key !== "normal" ? (
            <StatusChip label={project.status.label} tone={project.status.tone} />
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {project.type ? <Chip variant="caption" color="neutral">{project.type.label}</Chip> : null}
        <Chip variant="caption" color={OPEN_SOURCE_CHIP[project.open_source]}>
          {OPEN_SOURCE_LABELS[project.open_source]}
        </Chip>
      </div>

      <p className="mt-3 line-clamp-3 text-body-2-regular leading-relaxed text-text-secondary">
        {excerpt(project.readme, 140) || "作者还没有填写项目简介。"}
      </p>

      <div className="mt-auto flex items-center gap-2 pt-4">
        <span className="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-background-secondary-default text-[10px] font-semibold text-text-tertiary">
          {ownerIcon ? (
            <img src={ownerIcon} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
          ) : (
            initials(ownerName)
          )}
        </span>
        <span className="min-w-0 flex-1 truncate text-caption-1-regular text-text-tertiary">
          {ownerName}
        </span>
      </div>
    </article>
  );
}
