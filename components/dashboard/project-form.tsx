"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { FormMessage } from "@/components/auth/form-message";
import { GalleryField } from "@/components/forms/gallery-field";
import { ImageField } from "@/components/forms/image-field";
import { MarkdownEditor } from "@/components/forms/markdown-editor";
import { SubmitButton } from "@/components/forms/submit-button";
import { createProjectAction, updateProjectAction } from "@/lib/actions/projects";
import { createUnclaimedProjectAction } from "@/lib/actions/claims";
import type { ProjectJoined, ProjectStatusRow, ProjectTypeRow } from "@/lib/types";

export interface ProjectOwnerOption {
  id: string;
  name: string;
  slug: string;
}

export interface ProjectOwnerAdmin {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
}

export function ProjectForm({
  mode,
  project,
  types,
  organizations,
  organizationAdmins = {},
  currentUserId,
  isAdmin = false,
  statuses,
  defaultOrganizationId,
  unclaimed = false,
}: {
  mode: "create" | "edit";
  project?: ProjectJoined;
  types: ProjectTypeRow[];
  organizations: ProjectOwnerOption[];
  organizationAdmins?: Record<string, ProjectOwnerAdmin[]>;
  currentUserId: string;
  isAdmin?: boolean;
  statuses: ProjectStatusRow[];
  defaultOrganizationId?: string;
  unclaimed?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    mode === "create"
      ? unclaimed
        ? createUnclaimedProjectAction
        : createProjectAction
      : updateProjectAction,
    undefined,
  );
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  const initialOwner = project?.owner_organization_id
    ? `org:${project.owner_organization_id}`
    : defaultOrganizationId
      ? `org:${defaultOrganizationId}`
      : unclaimed
        ? "unclaimed"
        : "user";
  const initialOrgAdmins = initialOwner.startsWith("org:")
    ? (organizationAdmins[initialOwner.slice(4)] ?? [])
    : [];
  const initialPrimaryOwner =
    project?.primary_owner_user_id ??
    (unclaimed
      ? ""
      : initialOrgAdmins.find((admin) => admin.id === currentUserId)?.id ??
        initialOrgAdmins[0]?.id ??
        currentUserId);
  const [owner, setOwner] = useState(initialOwner);
  const [primaryOwner, setPrimaryOwner] = useState(initialPrimaryOwner);
  const isOrganization = owner.startsWith("org:");
  const organizationId = isOrganization ? owner.slice(4) : "";
  const organizationAdminOptions = organizationAdmins[organizationId] ?? [];

  const selectOwner = (key: string) => {
    setOwner(key);
    if (unclaimed) {
      setPrimaryOwner("");
      return;
    }
    if (key.startsWith("org:")) {
      const admins = organizationAdmins[key.slice(4)] ?? [];
      setPrimaryOwner(
        admins.find((admin) => admin.id === currentUserId)?.id ?? admins[0]?.id ?? "",
      );
    } else {
      setPrimaryOwner(currentUserId);
    }
  };

  const currentStatusKey = project?.status?.key ?? "normal";
  const canChooseStatus =
    mode === "edit" && statuses.some((status) => status.key === currentStatusKey);

  return (
    <form action={formAction} className="space-y-5">
      {project ? <input type="hidden" name="projectId" value={project.id} /> : null}
      {project ? <input type="hidden" name="shortId" value={project.short_id} /> : null}

      {mode === "create" ? (
        <section className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
          <div>
            <h2 className="text-title-3-semibold text-text-primary">
              {unclaimed ? "项目归属" : "发布身份"}
            </h2>
            <p className="mt-1 text-caption-1-regular text-text-tertiary">
              {unclaimed
                ? "创建独立待认领项目，或绑定到一个待认领组织。组织项目需通过认领所属组织获得管理方。"
                : "选择个人或以组织身份发布。组织身份需要你是该组织的创始人或管理员，且组织已通过审核。"}
            </p>
          </div>
          <Select
            label={unclaimed ? "归属方式" : "发布身份"}
            selectedKey={owner}
            onSelectionChange={(key) => selectOwner(String(key))}
          >
            <SelectItem id={unclaimed ? "unclaimed" : "user"}>
              {unclaimed ? "独立待认领项目" : "个人"}
            </SelectItem>
            {organizations.map((organization) => (
              <SelectItem key={organization.id} id={`org:${organization.id}`}>
                {unclaimed ? `${organization.name}（待认领组织）` : organization.name}
              </SelectItem>
            ))}
          </Select>
          <input type="hidden" name="ownerKind" value={isOrganization ? "organization" : "user"} />
          {isOrganization ? (
            <input type="hidden" name="organizationId" value={organizationId} />
          ) : null}
          {errors?.organizationId ? (
            <p className="text-caption-1-regular text-text-error-primary">{errors.organizationId}</p>
          ) : null}
          {!unclaimed ? (
            isOrganization ? (
              organizationAdminOptions.length > 0 ? (
                <div>
                  <Select
                    label="主拥有人"
                    name="primaryOwnerUserId"
                    selectedKey={primaryOwner}
                    onSelectionChange={(key) => setPrimaryOwner(String(key))}
                  >
                    {organizationAdminOptions.map((admin) => (
                      <SelectItem key={admin.id} id={admin.id}>
                        {admin.display_name}（@{admin.handle}）
                      </SelectItem>
                    ))}
                  </Select>
                  <p className="mt-1 text-caption-2-regular text-text-tertiary">
                    主拥有人可以单独删除该项目，请选择组织创始人或管理员。
                  </p>
                  {errors?.primaryOwnerUserId ? (
                    <p className="mt-1 text-caption-1-regular text-text-error-primary">
                      {errors.primaryOwnerUserId}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-caption-1-regular text-text-error-primary">
                  该组织没有可用的创始人或管理员，暂时无法发布组织项目。
                </p>
              )
            ) : (
              <>
                <input type="hidden" name="primaryOwnerUserId" value={currentUserId} />
                <p className="text-caption-2-regular text-text-tertiary">
                  主拥有人：当前账号（个人项目可自行删除）。
                </p>
              </>
            )
          ) : null}
          {organizations.length === 0 ? (
            <p className="text-caption-2-regular text-text-tertiary">
              {unclaimed
                ? "暂无可绑定的待认领组织。可以先创建独立待认领项目，或先创建待认领组织。"
                : "你还没有可发布的组织。可以先以个人身份发布，或创建组织。"}
            </p>
          ) : null}
        </section>
      ) : (
        <>
          <input
            type="hidden"
            name="ownerKind"
            value={project?.owner_organization_id ? "organization" : "user"}
          />
          {project?.owner_organization_id ? (
            <input type="hidden" name="organizationId" value={project.owner_organization_id} />
          ) : null}
          {isAdmin &&
          project?.owner_organization_id &&
          organizationAdminOptions.length > 0 ? (
            <div>
              <Select
                label="主拥有人"
                name="primaryOwnerUserId"
                selectedKey={primaryOwner}
                onSelectionChange={(key) => setPrimaryOwner(String(key))}
              >
                {organizationAdminOptions.map((admin) => (
                  <SelectItem key={admin.id} id={admin.id}>
                    {admin.display_name}（@{admin.handle}）
                  </SelectItem>
                ))}
              </Select>
              <p className="mt-1 text-caption-2-regular text-text-tertiary">
                管理员可以调整组织项目的主拥有人。
              </p>
            </div>
          ) : (
            <>
              <input
                type="hidden"
                name="primaryOwnerUserId"
                value={project?.primary_owner_user_id ?? project?.owner_user_id ?? ""}
              />
              <p className="text-caption-2-regular text-text-tertiary">
                主拥有人：
                {project?.primary_owner?.display_name ??
                  project?.owner_user?.display_name ??
                  "未设置"}
              </p>
            </>
          )}
          {errors?.primaryOwnerUserId ? (
            <p className="text-caption-1-regular text-text-error-primary">
              {errors.primaryOwnerUserId}
            </p>
          ) : null}
          {!canChooseStatus ? <input type="hidden" name="statusKey" value="" /> : null}
        </>
      )}

      <section className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <h2 className="text-title-3-semibold text-text-primary">基本信息</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="项目名称"
            name="name"
            defaultValue={project?.name ?? ""}
            isRequired
            isInvalid={Boolean(errors?.name)}
            errorMessage={errors?.name}
          />
          <Input
            label="简称"
            name="shortName"
            defaultValue={project?.short_name ?? ""}
            isRequired
            isInvalid={Boolean(errors?.shortName)}
            errorMessage={errors?.shortName}
          />
        </div>

        {mode === "create" ? (
          <Input
            label="短 ID"
            name="shortId"
            defaultValue={project?.short_id ?? ""}
            placeholder="my-launcher"
            hint="3–32 位小写字母、数字或连字符；创建后不可修改，会用于项目地址。"
            isRequired
            isInvalid={Boolean(errors?.shortId)}
            errorMessage={errors?.shortId}
          />
        ) : (
          <Input
            label="短 ID"
            value={project?.short_id ?? ""}
            isReadOnly
            hint="短 ID 创建后不可修改。"
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Select label="项目类型" name="typeKey" defaultSelectedKey={project?.type_key} isRequired>
              {types.map((type) => (
                <SelectItem key={type.key} id={type.key}>
                  {type.label}
                </SelectItem>
              ))}
            </Select>
            {errors?.typeKey ? (
              <p className="mt-1 text-caption-1-regular text-text-error-primary">{errors.typeKey}</p>
            ) : null}
          </div>
          <div>
            <Select
              label="开源状态"
              name="openSource"
              defaultSelectedKey={project?.open_source ?? "full"}
              isRequired
            >
              <SelectItem id="full">完全开源</SelectItem>
              <SelectItem id="partial">部分开源</SelectItem>
              <SelectItem id="closed">闭源</SelectItem>
            </Select>
          </div>
        </div>

        <Input
          label="协议"
          name="license"
          defaultValue={project?.license ?? ""}
          placeholder="MIT / GPL-3.0 / 自定义"
          isRequired
          isInvalid={Boolean(errors?.license)}
          errorMessage={errors?.license}
        />

        {mode === "edit" ? (
          canChooseStatus ? (
            <div>
              <Select label="项目状态" name="statusKey" defaultSelectedKey={currentStatusKey}>
                {statuses.map((status) => (
                  <SelectItem key={status.key} id={status.key}>
                    {status.label}
                  </SelectItem>
                ))}
              </Select>
              <p className="mt-1 text-caption-2-regular text-text-tertiary">
                你可以自行设置正常、隐藏或下架；推荐、优秀项目与屏蔽由管理员设置。
              </p>
            </div>
          ) : (
            <p className="text-caption-1-regular text-text-tertiary">
              当前状态「{project?.status?.label ?? currentStatusKey}」由管理员管理，不能在此修改。
            </p>
          )
        ) : (
          <input type="hidden" name="statusKey" value="normal" />
        )}
      </section>

      <section className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <h2 className="text-title-3-semibold text-text-primary">展示素材</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageField
            name="iconUrl"
            label="图标"
            kind="icon"
            defaultValue={project?.icon_url}
            hint="建议方形 PNG，最大 2MB。"
          />
          <ImageField
            name="coverUrl"
            label="Banner 图片"
            kind="cover"
            defaultValue={project?.cover_url}
            hint="项目详情页顶部横幅，建议 16:9，最大 5MB。"
          />
        </div>
        <GalleryField
          name="promoImages"
          label="宣传图"
          defaultValue={project?.promo_images}
          hint="支持上传 PNG、JPEG、WebP、GIF，或添加公开图片链接；最多 10 张，可调整详情页轮播顺序。"
        />
        <MarkdownEditor
          name="readme"
          label="README"
          defaultValue={project?.readme}
          rows={16}
          hint="支持 Markdown（含表格与代码块）。请说明项目定位、安装方式、依赖与已知限制。"
        />
        {errors?.readme ? (
          <p className="text-caption-1-regular text-text-error-primary">{errors.readme}</p>
        ) : null}
      </section>

      <section className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <h2 className="text-title-3-semibold text-text-primary">链接与法务</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="官网"
            name="websiteUrl"
            type="url"
            defaultValue={project?.website_url ?? ""}
            placeholder="https://"
            isRequired
            isInvalid={Boolean(errors?.websiteUrl)}
            errorMessage={errors?.websiteUrl}
          />
          <Input
            label="文档"
            name="docsUrl"
            type="url"
            defaultValue={project?.docs_url ?? ""}
            placeholder="https://"
            isRequired
            isInvalid={Boolean(errors?.docsUrl)}
            errorMessage={errors?.docsUrl}
          />
          <Input
            label="隐私协议"
            name="privacyUrl"
            type="url"
            defaultValue={project?.privacy_url ?? ""}
            placeholder="https://"
            isRequired
            isInvalid={Boolean(errors?.privacyUrl)}
            errorMessage={errors?.privacyUrl}
          />
          <Input
            label="用户协议"
            name="termsUrl"
            type="url"
            defaultValue={project?.terms_url ?? ""}
            placeholder="https://"
            isRequired
            isInvalid={Boolean(errors?.termsUrl)}
            errorMessage={errors?.termsUrl}
          />
        </div>
        <Input
          label="版权信息"
          name="copyrightText"
          defaultValue={project?.copyright_text ?? ""}
          placeholder="© 2026 项目作者"
          isRequired
          isInvalid={Boolean(errors?.copyrightText)}
          errorMessage={errors?.copyrightText}
        />
      </section>

      {mode === "create" ? (
        <section className="space-y-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
          <Checkbox name="confirmRights" value="on">
            我确认拥有发布该项目的权利，项目不包含游戏本体、破解或绕过正版验证内容，并同意
            <Link href="/legal/disclaimer" className="mx-1 text-accent-500 hover:underline">
              项目免责声明
            </Link>
            。
          </Checkbox>
          {errors?.confirmRights ? (
            <p className="text-caption-1-regular text-text-error-primary">{errors.confirmRights}</p>
          ) : null}
          <FormMessage state={state} toastSuccess />
          <div className="flex flex-wrap gap-2">
            <SubmitButton name="intent" value="normal" disabled={pending}>
              {pending ? "提交中…" : unclaimed ? "创建待认领项目" : "发布项目"}
            </SubmitButton>
            <SubmitButton name="intent" value="hidden" variant="secondary" disabled={pending}>
              保存为未公开
            </SubmitButton>
          </div>
        </section>
      ) : (
        <section className="space-y-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
          <FormMessage state={state} toastSuccess />
          <SubmitButton disabled={pending}>{pending ? "保存中…" : "保存修改"}</SubmitButton>
        </section>
      )}
    </form>
  );
}
