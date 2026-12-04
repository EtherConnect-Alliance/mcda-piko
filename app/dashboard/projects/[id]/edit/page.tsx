import { notFound } from "next/navigation";
import { RiExternalLinkLine } from "@remixicon/react";

import { ProjectForm } from "@/components/dashboard/project-form";
import { ProjectMaintainersPanel } from "@/components/dashboard/project-maintainers-panel";
import { ProjectTransferForm } from "@/components/dashboard/project-transfer-form";
import { ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { ToastActionForm } from "@/components/forms/toast-action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { StatusChip } from "@/components/ui/status-chip";
import { REVIEW_STATUS_CHIP, REVIEW_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { isAdmin, requireUser } from "@/lib/auth";
import { deleteProjectAction, setProjectReviewStatusAction } from "@/lib/actions/projects";
import { getProjectById, getProjectMaintainers, getProjectStatusEvents } from "@/lib/queries/projects";
import { getAllOrganizations } from "@/lib/queries/admin";
import { getMyOrganizations } from "@/lib/queries/organizations";
import { getProjectStatuses, getProjectTypes } from "@/lib/queries/taxonomy";

type Params = { id: string };

export default async function EditProjectPage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/projects/${id}/edit`);

  const project = await getProjectById(id);
  if (!project) notFound();

  const [types, allStatuses, memberships, events, maintainers] = await Promise.all([
    getProjectTypes(),
    getProjectStatuses(),
    getMyOrganizations(user.authId),
    getProjectStatusEvents(id),
    getProjectMaintainers(id),
  ]);

  const orgAdmin = project.owner_organization_id
    ? memberships.some(
        (membership) =>
          membership.organization?.id === project.owner_organization_id &&
          (membership.role === "founder" || membership.role === "admin"),
      )
    : false;

  const canManage =
    isAdmin(user) ||
    project.owner_user_id === user.authId ||
    orgAdmin ||
    maintainers.some((maintainer) => maintainer.user_id === user.authId);
  if (!canManage) notFound();

  const canDelete = isAdmin(user) || project.owner_user_id === user.authId || orgAdmin;
  const canManageMaintainers = canDelete;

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

  const transferOrganizations = isAdmin(user)
    ? (await getAllOrganizations())
        .filter(
          (organization) =>
            organization.status === "active" && !organization.claimable,
        )
        .map((organization) => ({
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
        }))
    : organizations;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">项目设置</h1>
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

      <ProjectMaintainersPanel
        project={project}
        maintainers={maintainers}
        canManage={canManageMaintainers}
      />

      {canDelete ? (
        <ProjectTransferForm
          project={project}
          organizations={transferOrganizations}
          defaultHandle={user.profile.handle}
        />
      ) : null}

      <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-title-3-semibold text-text-primary">项目审查</h2>
            <p className="mt-1 text-caption-1-regular text-text-tertiary">
              审查状态面向公众展示；只有管理员可以修改。
            </p>
          </div>
          <StatusChip
            label={REVIEW_STATUS_LABELS[project.review_status]}
            tone={REVIEW_STATUS_CHIP[project.review_status]}
          />
        </div>
        {isAdmin(user) ? (
          <ToastActionForm
            action={setProjectReviewStatusAction}
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <input type="hidden" name="projectId" value={project.id} />
            <Select
              label="审查状态"
              name="reviewStatus"
              defaultSelectedKey={project.review_status}
              size="sm"
            >
              {(Object.keys(REVIEW_STATUS_LABELS) as (keyof typeof REVIEW_STATUS_LABELS)[]).map(
                (key) => (
                  <SelectItem key={key} id={key}>
                    {REVIEW_STATUS_LABELS[key]}
                  </SelectItem>
                ),
              )}
            </Select>
            <div className="min-w-0 flex-1">
              <Input
                label="审查备注（可选）"
                name="note"
                defaultValue={project.review_note ?? ""}
                maxLength={300}
              />
            </div>
            <SubmitButton size="small">保存审查</SubmitButton>
          </ToastActionForm>
        ) : (
          <p className="mt-3 text-body-2-regular text-text-tertiary">
            {project.review_note ?? "管理员尚未填写审查备注。"}
          </p>
        )}
      </section>

      {canDelete ? (
        <section className="rounded-3xl border border-border-error-default bg-background-primary-default p-5 sm:p-6">
          <h2 className="text-title-3-semibold text-text-primary">删除项目</h2>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            拥有者（组织项目为组织管理员）或管理员可以删除项目。删除后无法恢复，操作记录会随项目一并移除。
          </p>
          <ToastActionForm action={deleteProjectAction} className="mt-4">
            <input type="hidden" name="projectId" value={project.id} />
            <input type="hidden" name="redirectTo" value="/dashboard/projects" />
            <SubmitButton variant="danger" size="small">
              删除项目
            </SubmitButton>
          </ToastActionForm>
        </section>
      ) : null}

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
