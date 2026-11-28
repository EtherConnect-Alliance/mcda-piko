import Link from "next/link";

import { Avatar } from "@/components/base/avatar/avatar";
import { StatusChip } from "@/components/ui/status-chip";
import { ROLE_CHIP, ROLE_LABELS } from "@/lib/constants";
import { initials } from "@/lib/format";
import type { ProfileRow } from "@/lib/types";

export function MemberCard({ profile }: { profile: ProfileRow }) {
  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-5 transition-colors hover:border-border-button-hover hover:shadow-card">
      <div className="flex items-start gap-3">
        <Avatar
          size="lg"
          src={profile.avatar_url ?? undefined}
          initials={initials(profile.display_name)}
          alt={profile.display_name}
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-title-3-semibold text-text-primary">
            <Link
              href={`/members/${profile.handle}`}
              className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:ring-border-focus-ring"
            >
              {profile.display_name}
            </Link>
          </h3>
          <p className="truncate text-caption-1-regular text-text-tertiary">@{profile.handle}</p>
        </div>
        <StatusChip label={ROLE_LABELS[profile.role]} tone={ROLE_CHIP[profile.role]} />
      </div>

      <p className="mt-3 line-clamp-3 text-body-2-regular leading-relaxed text-text-secondary">
        {profile.bio || "这位开发者还没有填写简介。"}
      </p>
    </article>
  );
}
