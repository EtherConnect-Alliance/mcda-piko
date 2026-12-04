import { ProjectForm } from "@/components/dashboard/project-form";
import { requireAdmin } from "@/lib/auth";
import { getClaimableOrganizations } from "@/lib/queries/claims";
import { getProjectStatuses, getProjectTypes } from "@/lib/queries/taxonomy";

export default async function NewUnclaimedProjectPage() {
  const user = await requireAdmin();
  const [types, statuses, organizations] = await Promise.all([
    getProjectTypes(),
    getProjectStatuses(),
    getClaimableOrganizations(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">创建待认领项目</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          创建独立待认领项目，或将项目绑定到一个待认领组织。认领申请需经管理员审核。
        </p>
      </div>
      <ProjectForm
        mode="create"
        types={types}
        statuses={statuses}
        organizations={organizations}
        currentUserId={user.authId}
        unclaimed
      />
    </div>
  );
}
