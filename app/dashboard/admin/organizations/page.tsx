import Link from "next/link";
import { RiAddLine } from "@remixicon/react";

import { ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Textarea } from "@/components/base/textarea/textarea";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { SubmitButton } from "@/components/forms/submit-button";
import { StatusChip } from "@/components/ui/status-chip";
import { ORG_STATUS_CHIP, ORG_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { getAllOrganizations } from "@/lib/queries/admin";
import { reviewOrganizationAction, setOrganizationStatusAction } from "@/lib/actions/admin";
import type { FormAction } from "@/lib/actions/helpers";

const review = reviewOrganizationAction as unknown as FormAction;
const setStatus = setOrganizationStatusAction as unknown as FormAction;

export default async function AdminOrganizationsPage() {
  await requireAdmin();
  const organizations = await getAllOrganizations();
  const pending = organizations.filter((organization) => organization.status === "pending");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-title-1-semibold text-text-primary">组织管理</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            审核组织申请、查看组织状态。停用组织会使其公开页与组织项目对公众不可见。
          </p>
        </div>
        <ButtonLink href="/dashboard/admin/organizations/new" size="small" leadingIcon={RiAddLine}>
          创建待认领组织
        </ButtonLink>
      </div>

      <SectionTabs
        ariaLabel="管理审核"
        tabs={[
          { href: "/dashboard/admin/applications", label: "开发者认证", active: false },
          { href: "/dashboard/admin/organizations", label: "组织入驻", active: true },
          { href: "/dashboard/admin/projects", label: "项目审核", active: false },
          { href: "/dashboard/admin/claims", label: "认领审核", active: false },
        ]}
      />

      {pending.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
          没有待审核的组织。
        </div>
      ) : (
        <ul className="space-y-4">
          {pending.map((organization) => (
            <li key={organization.id} className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-title-3-semibold text-text-primary">{organization.name}</p>
                <StatusChip
                  label={ORG_STATUS_LABELS[organization.status]}
                  tone={ORG_STATUS_CHIP[organization.status]}
                />
                <span className="text-caption-2-regular text-text-tertiary">{organization.slug}</span>
              </div>
              <p className="mt-1 text-caption-1-regular text-text-tertiary">
                创建于 {formatDateTime(organization.created_at)}
                {organization.website_url ? ` · ${organization.website_url}` : ""}
              </p>
              <p className="mt-2 whitespace-pre-line rounded-2xl bg-background-secondary-default p-4 text-body-2-regular leading-relaxed text-text-secondary">
                {organization.description ?? "未填写简介"}
              </p>

              <form action={review} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={organization.id} />
                <Textarea
                  label="审核意见（驳回时必填）"
                  name="note"
                  rows={2}
                  maxLength={500}
                  placeholder="例如：请补充组织官网或成员信息。"
                />
                <div className="flex flex-wrap gap-2">
                  <SubmitButton name="decision" value="approve" size="small">
                    通过审核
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

      <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
        <div className="border-b border-separator-border px-5 py-3">
          <h2 className="text-title-3-semibold text-text-primary">全部组织</h2>
        </div>
        <ul className="divide-y divide-separator-border">
          {organizations.map((organization) => (
            <li key={organization.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/organizations/${organization.slug}`}
                  className="min-w-0 flex-1 truncate text-body-2-regular text-text-primary hover:text-accent-500"
                >
                  {organization.name}
                </Link>
                <StatusChip
                  label={ORG_STATUS_LABELS[organization.status]}
                  tone={ORG_STATUS_CHIP[organization.status]}
                />
                {organization.claimable ? <StatusChip label="待认领" tone="yellow" /> : null}
                <span className="text-caption-2-regular text-text-tertiary">
                  {organization.slug}
                </span>
              </div>
              {!organization.claimable && (organization.status === "active" || organization.status === "suspended") ? (
                <details className="mt-2">
                  <summary className="cursor-pointer list-none text-caption-1-medium text-text-secondary [&::-webkit-details-marker]:hidden">
                    {organization.status === "active" ? "停用组织" : "恢复组织"}
                  </summary>
                  <form action={setStatus} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
                    <input type="hidden" name="id" value={organization.id} />
                    <input
                      type="hidden"
                      name="suspended"
                      value={organization.status === "active" ? "true" : "false"}
                    />
                    <div className="min-w-0 flex-1">
                      <Input name="note" placeholder="原因 / 备注（可选）" aria-label="组织状态备注" />
                    </div>
                    <SubmitButton size="small" variant="secondary">
                      {organization.status === "active" ? "确认停用" : "确认恢复"}
                    </SubmitButton>
                  </form>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
