"use client";

import { useActionState } from "react";

import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { Textarea } from "@/components/base/textarea/textarea";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { saveAwardAction } from "@/lib/actions/awards";
import { AWARD_STATUS_LABELS, AWARD_TYPE_LABELS } from "@/lib/constants";
import type { AwardRow } from "@/lib/types";

export function AwardForm({ award }: { award?: AwardRow }) {
  const [state, formAction, pending] = useActionState(saveAwardAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-5">
      {award ? <input type="hidden" name="awardId" value={award.id} /> : null}

      <section className="space-y-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <Input
          label="评优名称"
          name="name"
          defaultValue={award?.name ?? ""}
          placeholder="例如：2026 年度 MCDA 优秀项目评选"
          isRequired
          isInvalid={Boolean(errors?.name)}
          errorMessage={errors?.name}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Select label="类型" name="type" defaultSelectedKey={award?.type ?? "internal"} isRequired>
              {(Object.keys(AWARD_TYPE_LABELS) as (keyof typeof AWARD_TYPE_LABELS)[]).map((key) => (
                <SelectItem key={key} id={key}>
                  {AWARD_TYPE_LABELS[key]}
                </SelectItem>
              ))}
            </Select>
            {errors?.type ? (
              <p className="mt-1 text-caption-1-regular text-text-error-primary">{errors.type}</p>
            ) : null}
          </div>
          <div>
            <Select
              label="状态"
              name="status"
              defaultSelectedKey={award?.status ?? "unpublished"}
              isRequired
            >
              {(Object.keys(AWARD_STATUS_LABELS) as (keyof typeof AWARD_STATUS_LABELS)[]).map(
                (key) => (
                  <SelectItem key={key} id={key}>
                    {AWARD_STATUS_LABELS[key]}
                  </SelectItem>
                ),
              )}
            </Select>
            {errors?.status ? (
              <p className="mt-1 text-caption-1-regular text-text-error-primary">{errors.status}</p>
            ) : null}
          </div>
        </div>

        <Checkbox name="votingEnabled" defaultSelected={award?.voting_enabled ?? false}>
          开放投票
        </Checkbox>

        <div>
          <Textarea
            label="奖项名称"
            name="awardNames"
            defaultValue={award?.award_names.join("\n") ?? ""}
            rows={4}
            placeholder={"每行一个奖项名称，例如：\n年度优秀启动器\n年度新锐开发者"}
            hint="每行一个，最多 20 个。"
            isInvalid={Boolean(errors?.awardNames)}
          />
          {errors?.awardNames ? (
            <p className="mt-1 text-caption-1-regular text-text-error-primary">
              {errors.awardNames}
            </p>
          ) : null}
        </div>

        <Textarea
          label="简介（可选）"
          name="description"
          defaultValue={award?.description ?? ""}
          rows={3}
          maxLength={1000}
          showCount
          placeholder="说明评优范围、参评方式或评审原则。"
        />
      </section>

      <section className="space-y-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <FormMessage state={state} toastSuccess />
        <SubmitButton disabled={pending}>{pending ? "保存中…" : "保存评优"}</SubmitButton>
      </section>
    </form>
  );
}
