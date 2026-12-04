import { Chip } from "@/components/base/badges/chip";
import { StatusChip } from "@/components/ui/status-chip";
import {
  AWARD_STATUS_CHIP,
  AWARD_STATUS_LABELS,
  AWARD_TYPE_LABELS,
} from "@/lib/constants";
import type { AwardRow } from "@/lib/types";

export function AwardCard({ award }: { award: AwardRow }) {
  return (
    <article className="flex h-full flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-title-3-semibold text-text-primary">{award.name}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Chip variant="caption" color="neutral">
              {AWARD_TYPE_LABELS[award.type]}
            </Chip>
            <StatusChip
              label={AWARD_STATUS_LABELS[award.status]}
              tone={AWARD_STATUS_CHIP[award.status]}
            />
            {award.voting_enabled ? (
              <Chip variant="caption" color="cyan">
                投票
              </Chip>
            ) : null}
          </div>
        </div>
      </div>

      {award.award_names.length > 0 ? (
        <div className="mt-4">
          <p className="text-caption-1-semibold text-text-tertiary">奖项</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {award.award_names.map((name) => (
              <li key={name}>
                <Chip variant="caption" color="soft">
                  {name}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {award.description ? (
        <p className="mt-4 text-body-2-regular leading-relaxed text-text-secondary">
          {award.description}
        </p>
      ) : null}
    </article>
  );
}
