import Link from "next/link";
import { RiAddLine } from "@remixicon/react";

import { Chip } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import { ToastActionForm } from "@/components/forms/toast-action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { StatusChip } from "@/components/ui/status-chip";
import { deleteAwardAction } from "@/lib/actions/awards";
import { requireAdmin } from "@/lib/auth";
import {
  AWARD_STATUS_CHIP,
  AWARD_STATUS_LABELS,
  AWARD_TYPE_LABELS,
} from "@/lib/constants";
import { getAdminAwards } from "@/lib/queries/awards";

export default async function AdminAwardsPage() {
  await requireAdmin();
  const awards = await getAdminAwards();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">评优管理</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            创建联盟评优，配置类型、状态、投票与奖项名称。公开状态的评优会显示在官网评优页。
          </p>
        </div>
        <ButtonLink href="/dashboard/admin/awards/new" size="small" leadingIcon={RiAddLine}>
          新建评优
        </ButtonLink>
      </div>

      {awards.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
          还没有评优活动。
        </div>
      ) : (
        <ul className="space-y-3">
          {awards.map((award) => (
            <li
              key={award.id}
              className="rounded-3xl border border-border-button-default bg-background-primary-default p-5"
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-title-3-semibold text-text-primary">{award.name}</p>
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
                  {award.award_names.length > 0 ? (
                    <p className="mt-2 text-caption-1-regular text-text-tertiary">
                      奖项：{award.award_names.join(" / ")}
                    </p>
                  ) : null}
                  {award.description ? (
                    <p className="mt-1 line-clamp-2 text-body-2-regular text-text-secondary">
                      {award.description}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/admin/awards/${award.id}/edit`}
                    className="text-caption-1-medium text-accent-500 hover:underline"
                  >
                    编辑
                  </Link>
                  <ToastActionForm action={deleteAwardAction}>
                    <input type="hidden" name="awardId" value={award.id} />
                    <SubmitButton size="xs" variant="ghost">
                      删除
                    </SubmitButton>
                  </ToastActionForm>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
