"use client";

import { useActionState } from "react";

import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Textarea } from "@/components/base/textarea/textarea";
import { FormMessage } from "@/components/auth/form-message";
import { ImageField } from "@/components/forms/image-field";
import { createOrganizationAction, updateOrganizationAction } from "@/lib/actions/organizations";
import { createUnclaimedOrganizationAction } from "@/lib/actions/claims";
import type { OrganizationRow } from "@/lib/types";

function Fields({
  organization,
  errors,
}: {
  organization?: OrganizationRow;
  errors?: Record<string, string>;
}) {
  return (
    <>
      <Input
        label="组织名称"
        name="name"
        defaultValue={organization?.name ?? ""}
        placeholder="例如：示例技术组"
        isRequired
        isInvalid={Boolean(errors?.name)}
        errorMessage={errors?.name}
      />
      <Input
        label="组织短链"
        name="slug"
        defaultValue={organization?.slug ?? ""}
        placeholder="example-team"
        hint="3–48 位小写字母、数字或连字符，用于组织主页地址。"
        isRequired
        isInvalid={Boolean(errors?.slug)}
        errorMessage={errors?.slug}
      />
      <Input
        label="简称（可选）"
        name="shortName"
        defaultValue={organization?.short_name ?? ""}
        placeholder="示例组"
        isInvalid={Boolean(errors?.shortName)}
        errorMessage={errors?.shortName}
      />
      <Textarea
        label="组织简介"
        name="description"
        defaultValue={organization?.description ?? ""}
        rows={5}
        maxLength={1000}
        showCount
        isRequired
        placeholder="介绍组织的方向、代表项目与协作方式。"
      />
      {errors?.description ? (
        <p className="text-caption-1-regular text-text-error-primary">{errors.description}</p>
      ) : null}
      <Input
        label="官网（可选）"
        name="websiteUrl"
        defaultValue={organization?.website_url ?? ""}
        placeholder="https://"
        isInvalid={Boolean(errors?.websiteUrl)}
        errorMessage={errors?.websiteUrl}
      />
      <Input
        label="联系邮箱 / 联系方式（可选）"
        name="contact"
        defaultValue={organization?.contact ?? ""}
        placeholder="contact@example.com"
        isInvalid={Boolean(errors?.contact)}
        errorMessage={errors?.contact}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <ImageField
          name="iconUrl"
          label="组织图标"
          kind="icon"
          defaultValue={organization?.icon_url}
          hint="PNG/JPEG/WebP，最大 2MB。"
        />
        <ImageField
          name="coverUrl"
          label="组织封面（可选）"
          kind="cover"
          defaultValue={organization?.cover_url}
          hint="PNG/JPEG/WebP，最大 5MB。"
        />
      </div>
    </>
  );
}

export function CreateOrganizationForm({ unclaimed = false }: { unclaimed?: boolean }) {
  const [state, formAction, pending] = useActionState(
    unclaimed ? createUnclaimedOrganizationAction : createOrganizationAction,
    undefined,
  );
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <Fields errors={errors} />
      <FormMessage state={state} toastSuccess />
      <p className="text-caption-2-regular text-text-tertiary">
        {unclaimed
          ? "组织创建后立即公开并显示为待认领，不绑定当前管理员账户。用户提交认领材料后，需由管理员审核。"
          : "提交后组织处于「待审核」状态，管理员审核通过后公开。创始人可以编辑资料并邀请其他开发者。"}
      </p>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "提交中…" : unclaimed ? "创建待认领组织" : "提交组织申请"}
        </Button>
      </div>
    </form>
  );
}

export function UpdateOrganizationForm({ organization }: { organization: OrganizationRow }) {
  const [state, formAction, pending] = useActionState(updateOrganizationAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <input type="hidden" name="organizationId" value={organization.id} />
      <Fields organization={organization} errors={errors} />
      <FormMessage state={state} toastSuccess />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "保存中…" : "保存组织资料"}
        </Button>
      </div>
    </form>
  );
}
