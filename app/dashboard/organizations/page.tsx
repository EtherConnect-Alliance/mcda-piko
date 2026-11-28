import { ButtonLink } from "@/components/base/buttons/button";
import { DashboardOrganizationsTable } from "@/components/dashboard/dashboard-organizations-table";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { requireUser } from "@/lib/auth";
import { getMyOrganizations } from "@/lib/queries/organizations";

export default async function MyOrganizationsPage() {
  const user = await requireUser("/dashboard/organizations");
  const memberships = await getMyOrganizations(user.authId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">我的组织</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            你是创始人或成员的组织。创始人/管理员可以管理成员并以组织身份发布项目。
          </p>
        </div>
        <ButtonLink href="/dashboard/organizations/new" size="small">
          创建组织
        </ButtonLink>
      </div>

      <SectionTabs
        ariaLabel="组织"
        tabs={[
          { href: "/dashboard/organizations", label: "我的组织", active: true },
          { href: "/dashboard/invitations", label: "收到的邀请", active: false },
        ]}
      />

      {memberships.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-10 text-center">
          <p className="text-title-3-semibold text-text-primary">还没有加入组织</p>
          <p className="mt-2 text-body-2-regular text-text-tertiary">
            你可以申请创建一个组织，或等待其他组织邀请你加入。
          </p>
          <ButtonLink href="/dashboard/organizations/new" size="small" className="mt-5">
            申请创建组织
          </ButtonLink>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
          <DashboardOrganizationsTable memberships={memberships} />
        </div>
      )}
    </div>
  );
}
