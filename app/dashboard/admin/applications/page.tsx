import { Chip } from "@/components/base/badges/chip";
import { Avatar } from "@/components/base/avatar/avatar";
import { Textarea } from "@/components/base/textarea/textarea";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { SubmitButton } from "@/components/forms/submit-button";
import { StatusChip } from "@/components/ui/status-chip";
import { APPLICATION_STATUS_CHIP, APPLICATION_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime, initials } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { getAdminApplications } from "@/lib/queries/admin";
import { reviewDeveloperApplicationAction } from "@/lib/actions/admin";
import type { FormAction } from "@/lib/actions/helpers";

const review = reviewDeveloperApplicationAction as unknown as FormAction;

export default async function AdminApplicationsPage() {
  await requireAdmin();
  const applications = await getAdminApplications();
  const pending = applications.filter((application) => application.status === "pending");
  const reviewed = applications.filter((application) => application.status !== "pending");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">审核队列</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          开发者认证申请。通过后用户获得发布项目与创建组织的权限。
        </p>
      </div>

      <SectionTabs
        ariaLabel="管理审核"
        tabs={[
          { href: "/dashboard/admin/applications", label: "开发者认证", active: true },
          { href: "/dashboard/admin/organizations", label: "组织入驻", active: false },
          { href: "/dashboard/admin/projects", label: "项目审核", active: false },
          { href: "/dashboard/admin/claims", label: "认领审核", active: false },
        ]}
      />

      {pending.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
          没有待审核的开发者申请。
        </div>
      ) : (
        <ul className="space-y-4">
          {pending.map((application) => (
            <li key={application.id} className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar
                  size="md"
                  src={application.profile?.avatar_url ?? undefined}
                  initials={initials(application.profile?.display_name ?? "用户")}
                  alt={application.profile?.display_name ?? "用户"}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-body-medium text-text-primary">
                    {application.profile?.display_name ?? "未知用户"}
                    {application.profile?.handle ? (
                      <span className="ms-2 text-caption-1-regular text-text-tertiary">
                        @{application.profile.handle}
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

              <p className="mt-3 whitespace-pre-line rounded-2xl bg-background-secondary-default p-4 text-body-2-regular leading-relaxed text-text-secondary">
                {application.statement}
              </p>
              {application.portfolio ? (
                <a
                  href={application.portfolio}
                  target="_blank"
                  rel="nofollow ugc noopener noreferrer"
                  className="mt-2 inline-block text-caption-1-regular text-accent-500 hover:underline"
                >
                  {application.portfolio}
                </a>
              ) : null}

              <form action={review} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={application.id} />
                <Textarea
                  label="审核意见（驳回时必填）"
                  name="note"
                  rows={2}
                  maxLength={500}
                  placeholder="例如：请补充项目仓库与维护计划。"
                />
                <div className="flex flex-wrap gap-2">
                  <SubmitButton name="decision" value="approve" size="small">
                    通过认证
                  </SubmitButton>
                  <SubmitButton name="decision" value="reject" variant="secondary" size="small">
                    驳回
                  </SubmitButton>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}

      {reviewed.length > 0 ? (
        <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
          <h2 className="text-title-3-semibold text-text-primary">最近处理</h2>
          <ul className="mt-3 divide-y divide-separator-border">
            {reviewed.slice(0, 10).map((application) => (
              <li key={application.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <span className="text-body-2-regular text-text-primary">
                  {application.profile?.display_name ?? "未知用户"}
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
