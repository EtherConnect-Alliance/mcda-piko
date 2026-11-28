import { notFound } from "next/navigation";
import { RiExternalLinkLine } from "@remixicon/react";

import { ProjectForm } from "@/components/dashboard/project-form";
import { ButtonLink } from "@/components/base/buttons/button";
import { StatusChip } from "@/components/ui/status-chip";
import { formatDateTime } from "@/lib/format";
import { isAdmin, requireUser } from "@/lib/auth";
import { getProjectById, getProjectStatusEvents } from "@/lib/queries/projects";
import { getMyOrganizations } from "@/lib/queries/organizations";
import { getProjectStatuses, getProjectTypes } from "@/lib/queries/taxonomy";

type Params = { id: string };

export default async function EditProjectPage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/projects/${id}/edit`);

  const project = await getProjectById(id);
  if (!project) notFound();

  const [types, allStatuses, memberships, events] = await Promise.all([
    getProjectTypes(),
    getProjectStatuses(),
    getMyOrganizations(user.authId),
    getProjectStatusEvents(id),
  ]);

  let canManage = isAdmin(user) || project.owner_user_id === user.authId;
  if (!canManage && project.owner_organization_id) {
    canManage = memberships.some(
      (membership) =>
        membership.organization?.id === project.owner_organization_id &&
        (membership.role === "founder" || membership.role === "admin"),
    );
  }
  if (!canManage) notFound();

  const ownerSettable = allStatuses.filter((status) => status.owner_settable);
  const statusLabels = new Map(
    allStatuses.map((status) => [status.key, { label: status.label, tone: status.tone }]),
  );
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">编辑项目</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-body-2-regular text-text-secondary">
            <span>{project.name}</span>
            <span className="text-text-tertiary">·</span>
            <span>{project.short_id}</span>
            {project.status ? (
              <StatusChip label={project.status.label} tone={project.status.tone} />
            ) : null}
          </div>
        </div>
        <ButtonLink
          href={`/projects/${project.short_id}`}
          variant="secondary"
          size="small"
          trailingIcon={RiExternalLinkLine}
        >
          查看公开页
        </ButtonLink>
      </div>

      <ProjectForm
        mode="edit"
        project={project}
        types={types}
        statuses={ownerSettable}
        organizations={organizations}
      />

      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 sm:p-6">
        <h2 className="text-title-3-semibold text-text-primary">最近状态变更</h2>
        <p className="mt-1 text-caption-1-regular text-text-tertiary">
          记录公开、隐藏、下架、推荐、优秀与屏蔽操作。
        </p>
        {events.length > 0 ? (
          <ul className="mt-4 divide-y divide-separator-border">
            {events.map((event) => {
              const to = statusLabels.get(event.to_key);
              const from = event.from_key ? statusLabels.get(event.from_key) : null;
              return (
                <li key={event.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <span className="text-caption-1-regular text-text-tertiary">
                    {formatDateTime(event.created_at)}
                  </span>
                  <span className="text-body-2-regular text-text-secondary">
                    {from?.label ?? "—"} → {to?.label ?? event.to_key}
                  </span>
                  {to ? <StatusChip label={to.label} tone={to.tone} /> : null}
                  {event.note ? (
                    <span className="min-w-0 flex-1 truncate text-caption-1-regular text-text-tertiary">
                      {event.note}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-body-2-regular text-text-tertiary">暂无状态变更记录。</p>
        )}
      </section>
    </div>
  );
}
