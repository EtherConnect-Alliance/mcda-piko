import { ProjectForm } from "@/components/dashboard/project-form";
import { isAdmin, requireDeveloper } from "@/lib/auth";
import { getProjectStatuses, getProjectTypes } from "@/lib/queries/taxonomy";
import { getMyOrganizations, getOrganizationAdmins } from "@/lib/queries/organizations";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireDeveloper();
  const params = await searchParams;

  const [types, statuses, memberships] = await Promise.all([
    getProjectTypes(),
    getProjectStatuses(),
    getMyOrganizations(user.authId),
  ]);

  const organizations = memberships
    .filter(
      (membership) =>
        membership.organization &&
        membership.organization.status === "active" &&
        (membership.role === "founder" || membership.role === "admin"),
    )
    .map((membership) => ({
      id: membership.organization!.id,
      name: membership.organization!.name,
      slug: membership.organization!.slug,
    }));

  const requestedOrg = first(params.org);
  const defaultOrganizationId = organizations.some((org) => org.id === requestedOrg)
    ? requestedOrg
    : undefined;
  const organizationAdmins = await getOrganizationAdmins(
    organizations.map((organization) => organization.id),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">发布项目</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          填写项目的必填信息。提交后可以选择立即公开，或先保存为未公开再完善。
        </p>
      </div>
      <ProjectForm
        mode="create"
        types={types}
        statuses={statuses}
        organizations={organizations}
        organizationAdmins={organizationAdmins}
        currentUserId={user.authId}
        isAdmin={isAdmin(user)}
        defaultOrganizationId={defaultOrganizationId}
      />
    </div>
  );
}
