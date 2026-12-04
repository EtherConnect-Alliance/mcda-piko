import { Avatar } from "@/components/base/avatar/avatar";
import { Chip } from "@/components/base/badges/chip";
import { Input } from "@/components/base/input/input";
import { ToastActionForm } from "@/components/forms/toast-action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  addProjectMaintainerAction,
  removeProjectMaintainerAction,
} from "@/lib/actions/projects";
import { formatDateTime, initials } from "@/lib/format";
import type { ProjectJoined, ProjectMaintainerView } from "@/lib/types";

export function ProjectMaintainersPanel({
  project,
  maintainers,
  canManage,
}: {
  project: ProjectJoined;
  maintainers: ProjectMaintainerView[];
  canManage: boolean;
}) {
  const owner = project.owner_user;
  const ownerName = project.owner_org?.name ?? owner?.display_name ?? "未设置拥有者";
  const ownerSubtitle = owner ? `@${owner.handle}` : project.owner_org ? "组织拥有者" : "项目尚无拥有者";

  return (
    <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-title-3-semibold text-text-primary">维护者</h2>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            参考 GitHub 仓库协作方式：拥有者可以邀请多名开发者共同管理项目，只有拥有者（组织项目为组织管理员）或管理员可以删除项目。
          </p>
        </div>
        <Chip variant="caption" color="neutral">
          {maintainers.length + (owner || project.owner_org ? 1 : 0)} 人
        </Chip>
      </div>

      <div className="mt-4 rounded-2xl bg-background-secondary-default p-4">
        <p className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
          拥有者
        </p>
        <div className="mt-2 flex items-center gap-3">
          <Avatar
            size="md"
            src={owner?.avatar_url ?? project.owner_org?.icon_url ?? undefined}
            initials={initials(ownerName)}
            alt={ownerName}
          />
          <div className="min-w-0">
            <p className="truncate text-body-medium text-text-primary">{ownerName}</p>
            <p className="truncate text-caption-1-regular text-text-tertiary">{ownerSubtitle}</p>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
          协作维护者
        </p>
        {maintainers.length === 0 ? (
          <p className="mt-2 text-body-2-regular text-text-tertiary">
            还没有添加其他维护者。拥有者可以邀请开发者共同管理项目。
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-separator-border">
            {maintainers.map((maintainer) =>
              maintainer.profile ? (
                <li
                  key={maintainer.user_id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <Avatar
                    size="sm"
                    src={maintainer.profile.avatar_url ?? undefined}
                    initials={initials(maintainer.profile.display_name)}
                    alt={maintainer.profile.display_name}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body-2-medium text-text-primary">
                      {maintainer.profile.display_name}
                    </p>
                    <p className="truncate text-caption-2-regular text-text-tertiary">
                      @{maintainer.profile.handle} · 添加于 {formatDateTime(maintainer.created_at)}
                    </p>
                  </div>
                  {canManage ? (
                    <ToastActionForm action={removeProjectMaintainerAction}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="userId" value={maintainer.user_id} />
                      <SubmitButton size="xs" variant="ghost">
                        移除
                      </SubmitButton>
                    </ToastActionForm>
                  ) : null}
                </li>
              ) : null,
            )}
          </ul>
        )}
      </div>

      {canManage ? (
        <ToastActionForm
          action={addProjectMaintainerAction}
          className="mt-5 flex flex-col gap-2 border-t border-separator-border pt-4 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="projectId" value={project.id} />
          <div className="w-full sm:max-w-sm">
            <Input
              label="添加维护者"
              name="handle"
              placeholder="输入开发者短名，例如 dev"
              hint="对方需已通过开发者认证；不包含拥有者本人。"
              isRequired
            />
          </div>
          <SubmitButton size="small">添加维护者</SubmitButton>
        </ToastActionForm>
      ) : (
        <p className="mt-4 border-t border-separator-border pt-3 text-caption-1-regular text-text-tertiary">
          只有拥有者或管理员可以添加、移除维护者。
        </p>
      )}
    </section>
  );
}
