/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

import { StatusChip } from "@/components/ui/status-chip";
import { ORG_STATUS_CHIP, ORG_STATUS_LABELS } from "@/lib/constants";
import { initials } from "@/lib/format";
import type { OrganizationRow } from "@/lib/types";

export function OrganizationCard({
  organization,
  memberCount,
  showStatus = false,
  href,
  roleLabel,
}: {
  organization: OrganizationRow;
  memberCount?: number;
  showStatus?: boolean;
  href?: string;
  roleLabel?: string;
}) {
  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-5 transition-colors hover:border-border-button-hover hover:shadow-card">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border-button-default bg-background-secondary-default text-title-3-semibold text-text-tertiary">
          {organization.icon_url ? (
            <img
              src={organization.icon_url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          ) : (
            initials(organization.name)
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-title-3-semibold text-text-primary">
            <Link
              href={href ?? `/organizations/${organization.slug}`}
              className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-border-focus-ring"
            >
              {organization.name}
            </Link>
          </h3>
          {organization.short_name ? (
            <p className="truncate text-caption-1-regular text-text-tertiary">
              {organization.short_name}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {showStatus ? (
            <StatusChip
              label={ORG_STATUS_LABELS[organization.status]}
              tone={ORG_STATUS_CHIP[organization.status]}
            />
          ) : null}
          {roleLabel ? <StatusChip label={roleLabel} tone="blue" /> : null}
        </div>
      </div>

      <p className="mt-3 line-clamp-3 text-body-2-regular leading-relaxed text-text-secondary">
        {organization.description || "这个组织还没有填写简介。"}
      </p>

      <div className="mt-auto flex items-center gap-3 pt-4 text-caption-1-regular text-text-tertiary">
        {typeof memberCount === "number" ? <span>{memberCount} 位成员</span> : null}
        {organization.website_url ? <span className="truncate">{organization.website_url}</span> : null}
      </div>
    </article>
  );
}
