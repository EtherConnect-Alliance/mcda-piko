import Link from "next/link";

import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Textarea } from "@/components/base/textarea/textarea";
import { ToastActionForm } from "@/components/forms/toast-action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { StatusChip } from "@/components/ui/status-chip";
import { reviewClaimApplicationAction } from "@/lib/actions/claims";
import { APPLICATION_STATUS_CHIP, APPLICATION_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime, initials } from "@/lib/format";
import { getAdminClaimApplications } from "@/lib/queries/claims";
import type { ClaimTargetType } from "@/lib/types";

export async function AdminClaimsPanel({ targetType }: { targetType: ClaimTargetType }) {
  const applications = (await getAdminClaimApplications()).filter(
    (application) => application.target_type === targetType,
  );
  const pending = applications.filter((application) => application.status === "pending");
  const reviewed = applications.filter((application) => application.status !== "pending");
  const label = targetType === "project" ? "项目" : "组织";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-title-2-semibold text-text-primary">{label}认领审核</h2>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          核对申请人的证明信息与 GitHub 个人主页。通过后系统会将目标绑定到申请人账户。
        </p>
      </div>

      {pending.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
          没有待审核的{label}认领申请。
        </div>
      ) : (
        <ul className="space-y-4">
          {pending.map((application) => {
            const targetName =
              application.project?.name ?? application.organization?.name ?? "目标已删除";
            const targetHref = application.project
              ? `/projects/${application.project.short_id}`
              : application.organization
                ? `/organizations/${application.organization.slug}`
                : null;

            return (
              <li
                key={application.id}
                className="rounded-3xl border border-border-button-default bg-background-primary-default p-5"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar
                    size="md"
                    src={application.applicant?.avatar_url ?? undefined}
                    initials={initials(application.applicant?.display_name ?? "用户")}
                    alt={application.applicant?.display_name ?? "用户"}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-body-medium text-text-primary">
                      {application.applicant?.display_name ?? "未知用户"}
                      {application.applicant?.handle ? (
                        <span className="ms-2 text-caption-1-regular text-text-tertiary">
                          @{application.applicant.handle}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-caption-2-regular text-text-tertiary">
                      提交于 {formatDateTime(application.created_at)}
                    </p>
                  </div>
                  <Chip color={APPLICATION_STATUS_CHIP[application.status]}>
                    {APPLICATION_STATUS_LABELS[application.status]}
                  </Chip>
                </div>

                <div className="mt-4 rounded-2xl bg-background-secondary-default p-4">
                  <p className="text-caption-1-medium text-text-tertiary">
                    申请认领{application.target_type === "project" ? "项目" : "组织"}
                  </p>
                  {targetHref ? (
                    <Link
                      href={targetHref}
                      className="mt-1 inline-block text-body-medium text-accent-500 hover:underline"
                    >
                      {targetName}
                    </Link>
                  ) : (
                    <p className="mt-1 text-body-medium text-text-primary">{targetName}</p>
                  )}
                </div>

                <div className="mt-3">
                  <h3 className="text-caption-1-semibold text-text-secondary">证明信息</h3>
                  <p className="mt-1 whitespace-pre-line rounded-2xl bg-background-secondary-default p-4 text-body-2-regular leading-relaxed text-text-secondary">
                    {application.proof}
                  </p>
                </div>
                <a
                  href={application.github_url}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                  className="mt-3 inline-block text-caption-1-regular text-accent-500 hover:underline"
                >
                  GitHub：{application.github_url}
                </a>

                <ToastActionForm action={reviewClaimApplicationAction} className="mt-4 space-y-3">
                  <input type="hidden" name="id" value={application.id} />
                  <Textarea
                    label="审核意见（驳回时必填）"
                    name="note"
                    rows={2}
                    maxLength={500}
                    placeholder="例如：请补充可验证的仓库提交记录或组织成员证明。"
                  />
                  <div className="flex flex-wrap gap-2">
                    <SubmitButton name="decision" value="approve" size="small">
                      通过并绑定
                    </SubmitButton>
                    <SubmitButton name="decision" value="reject" variant="secondary" size="small">
                      驳回
                    </SubmitButton>
                  </div>
                </ToastActionForm>
              </li>
            );
          })}
        </ul>
      )}

      {reviewed.length > 0 ? (
        <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
          <h3 className="text-title-3-semibold text-text-primary">最近处理</h3>
          <ul className="mt-3 divide-y divide-separator-border">
            {reviewed.slice(0, 10).map((application) => (
              <li key={application.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <span className="text-body-2-regular text-text-primary">
                  {application.applicant?.display_name ?? "未知用户"} ·{" "}
                  {application.project?.name ??
                    application.organization?.name ??
                    "目标已删除"}
                </span>
                <StatusChip
                  label={APPLICATION_STATUS_LABELS[application.status]}
                  tone={APPLICATION_STATUS_CHIP[application.status]}
                />
                <span className="ms-auto text-caption-2-regular text-text-tertiary">
                  {application.reviewed_at ? formatDateTime(application.reviewed_at) : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
