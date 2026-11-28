"use client";

import { useActionState } from "react";

import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { FormMessage } from "@/components/auth/form-message";
import { inviteMemberAction } from "@/lib/actions/organizations";

export function InviteMemberForm({ organizationId }: { organizationId: string }) {
  const [state, formAction, pending] = useActionState(inviteMemberAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
      <input type="hidden" name="organizationId" value={organizationId} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px_auto] sm:items-end">
        <Input
          label="开发者短名"
          name="handle"
          placeholder="developer-handle"
          isRequired
          isInvalid={Boolean(errors?.handle)}
          errorMessage={errors?.handle}
        />
        <Select label="角色" name="role" defaultSelectedKey="member">
          <SelectItem id="member">成员</SelectItem>
          <SelectItem id="admin">管理员</SelectItem>
        </Select>
        <Button type="submit" disabled={pending}>
          {pending ? "发送中…" : "发送邀请"}
        </Button>
      </div>
      <FormMessage state={state} toastSuccess />
      <p className="text-caption-2-regular text-text-tertiary">
        只能邀请已通过开发者认证的用户；同一时间只能有一条待处理邀请。
      </p>
    </form>
  );
}
