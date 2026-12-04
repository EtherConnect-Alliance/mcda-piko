"use client";

import { useActionState, useState } from "react";

import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { transferProjectOwnershipAction } from "@/lib/actions/projects";
import type { ProjectJoined } from "@/lib/types";

export interface TransferOrganizationOption {
  id: string;
  name: string;
}

export function ProjectTransferForm({
  project,
  organizations,
  defaultHandle,
}: {
  project: ProjectJoined;
  organizations: TransferOrganizationOption[];
  defaultHandle: string;
}) {
  const [state, formAction, pending] = useActionState(
    transferProjectOwnershipAction,
    undefined,
  );
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const [targetType, setTargetType] = useState<"user" | "organization">(
    project.owner_organization_id ? "user" : "organization",
  );

  return (
    <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 sm:p-6">
      <h2 className="text-title-3-semibold text-text-primary">转移项目</h2>
      <p className="mt-1 text-body-2-regular text-text-secondary">
        拥有者可以将个人项目转移给组织，或将组织项目转移给个人。协作者会保留，但转移后原拥有者的权限可能发生变化。
      </p>

      <form action={formAction} className="mt-4 space-y-4">
        <input type="hidden" name="projectId" value={project.id} />
        <Select
          label="转移到"
          name="targetType"
          selectedKey={targetType}
          onSelectionChange={(key) => setTargetType(String(key) as "user" | "organization")}
        >
          <SelectItem id="organization">组织</SelectItem>
          <SelectItem id="user">个人</SelectItem>
        </Select>

        {targetType === "organization" ? (
          <div>
            <Select label="目标组织" name="organizationId">
              {organizations.map((organization) => (
                <SelectItem key={organization.id} id={organization.id}>
                  {organization.name}
                </SelectItem>
              ))}
            </Select>
            {errors?.organizationId ? (
              <p className="mt-1 text-caption-1-regular text-text-error-primary">
                {errors.organizationId}
              </p>
            ) : null}
            {organizations.length === 0 ? (
              <p className="mt-1 text-caption-2-regular text-text-tertiary">
                你不是任何可用组织的管理员，暂时无法转移到组织。
              </p>
            ) : null}
          </div>
        ) : (
          <div>
            <Input
              label="目标开发者短名"
              name="handle"
              defaultValue={defaultHandle}
              placeholder="留空表示转移到自己"
              hint="对方需已通过开发者认证。留空则转移到当前账号。"
              isInvalid={Boolean(errors?.handle)}
            />
            {errors?.handle ? (
              <p className="mt-1 text-caption-1-regular text-text-error-primary">
                {errors.handle}
              </p>
            ) : null}
          </div>
        )}

        <div className="rounded-2xl bg-status-yellow-background px-3 py-2 text-caption-1-regular leading-relaxed text-status-yellow-text">
          转移后，项目会出现在新的拥有者名下；协作者列表保留。
        </div>

        <FormMessage state={state} toastSuccess />
        <SubmitButton variant="secondary" disabled={pending}>
          {pending ? "转移中…" : "确认转移"}
        </SubmitButton>
      </form>
    </section>
  );
}
