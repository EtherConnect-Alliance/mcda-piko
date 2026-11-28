"use client";

import { useActionState } from "react";

import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { updateSiteSettingsAction } from "@/lib/actions/admin";
import type { SiteSettings } from "@/lib/types";

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, formAction, pending] = useActionState(updateSiteSettingsAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div>
        <Select label="对外阶段" name="stage" defaultSelectedKey={settings.stage}>
          <SelectItem id="preparing">筹备中</SelectItem>
          <SelectItem id="live">正式联盟</SelectItem>
        </Select>
        <p className="mt-1 text-caption-2-regular text-text-tertiary">
          「筹备中」会在页头显示筹备说明；「正式」显示正式联盟标识。
        </p>
      </div>

      <Textarea
        label="页头公告"
        name="announcement"
        defaultValue={settings.announcement}
        rows={2}
        maxLength={300}
        showCount
        placeholder="例如：MCDA 正在筹备中，欢迎加入联盟。"
      />

      <Input
        label="联系邮箱"
        name="contactEmail"
        type="email"
        defaultValue={settings.contact_email}
        isRequired
        isInvalid={Boolean(errors?.contactEmail)}
        errorMessage={errors?.contactEmail}
      />

      <Checkbox name="joinOpen" defaultSelected={settings.join_open}>
        开放注册与入驻入口
      </Checkbox>

      <FormMessage state={state} toastSuccess />
      <SubmitButton disabled={pending}>{pending ? "保存中…" : "保存设置"}</SubmitButton>
    </form>
  );
}
