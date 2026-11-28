"use client";

import { useActionState } from "react";

import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Textarea } from "@/components/base/textarea/textarea";
import { FormMessage } from "@/components/auth/form-message";
import { applyDeveloperAction } from "@/lib/actions/verification";

export function DeveloperApplicationForm({ defaultStatement = "" }: { defaultStatement?: string }) {
  const [state, formAction, pending] = useActionState(applyDeveloperAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <Textarea
        label="申请说明"
        name="statement"
        defaultValue={defaultStatement}
        rows={6}
        maxLength={2000}
        showCount
        isRequired
        placeholder="介绍你正在开发或维护的项目、技术方向，以及希望参与联盟哪些工作。"
      />
      {errors?.statement ? (
        <p className="text-caption-1-regular text-text-error-primary">{errors.statement}</p>
      ) : null}
      <Input
        label="代表作品链接（可选）"
        name="portfolio"
        placeholder="https://"
        hint="仓库、官网或作品页，需以 http(s) 开头。"
        isInvalid={Boolean(errors?.portfolio)}
        errorMessage={errors?.portfolio}
      />
      <FormMessage state={state} toastSuccess />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "提交中…" : "提交认证申请"}
        </Button>
      </div>
    </form>
  );
}
