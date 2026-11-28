import { Chip } from "@/components/base/badges/chip";
import { StatusChip } from "@/components/ui/status-chip";
import { ButtonLink } from "@/components/base/buttons/button";
import { DeveloperApplicationForm } from "@/components/dashboard/verification-form";
import { isDeveloper, type CurrentUser } from "@/lib/auth";
import {
  APPLICATION_STATUS_CHIP,
  APPLICATION_STATUS_LABELS,
  ROLE_CHIP,
  ROLE_LABELS,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { DeveloperApplicationRow } from "@/lib/types";

export function VerificationPanel({
  user,
  application,
}: {
  user: CurrentUser;
  application: DeveloperApplicationRow | null;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
        <span className="text-body-2-regular text-text-secondary">当前角色</span>
        <StatusChip
          label={ROLE_LABELS[user.profile.role]}
          tone={ROLE_CHIP[user.profile.role]}
          variant="bold"
        />
        {application ? (
          <Chip color={APPLICATION_STATUS_CHIP[application.status]} variant="caption">
            申请{APPLICATION_STATUS_LABELS[application.status]}
          </Chip>
        ) : null}
        {isDeveloper(user) ? (
          <ButtonLink href="/dashboard/projects/new" size="small" className="ms-auto">
            发布项目
          </ButtonLink>
        ) : null}
      </div>

      {isDeveloper(user) ? (
        <div className="rounded-2xl border border-border-button-default bg-background-primary-default p-5">
          <h3 className="text-title-3-semibold text-text-primary">已通过开发者认证</h3>
          <p className="mt-2 text-body-2-regular text-text-secondary">
            你可以发布个人项目，或申请创建组织并以组织身份发布项目。
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href="/dashboard/projects/new" size="small">
              发布项目
            </ButtonLink>
            <ButtonLink href="/dashboard/organizations/new" variant="secondary" size="small">
              创建组织
            </ButtonLink>
          </div>
        </div>
      ) : application?.status === "pending" ? (
        <div className="rounded-2xl border border-border-button-default bg-background-primary-default p-5">
          <h3 className="text-title-3-semibold text-text-primary">申请审核中</h3>
          <p className="mt-1 text-caption-1-regular text-text-tertiary">
            提交于 {formatDateTime(application.created_at)} · 管理员审核后会更新你的角色
          </p>
          <p className="mt-4 whitespace-pre-line rounded-xl bg-background-secondary-default p-4 text-body-2-regular leading-relaxed text-text-secondary">
            {application.statement}
          </p>
        </div>
      ) : (
        <>
          {application?.status === "rejected" ? (
            <div className="rounded-2xl border border-status-rose-text/25 bg-status-rose-background p-5">
              <p className="text-body-medium text-status-rose-text">上次申请未通过</p>
              {application.review_note ? (
                <p className="mt-1 text-body-2-regular leading-relaxed text-status-rose-text">
                  审核意见：{application.review_note}
                </p>
              ) : null}
              <p className="mt-1 text-caption-1-regular text-status-rose-text">
                你可以补充说明后重新提交。
              </p>
            </div>
          ) : null}
          <DeveloperApplicationForm defaultStatement={application?.statement ?? ""} />
        </>
      )}
    </div>
  );
}
