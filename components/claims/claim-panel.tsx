"use client";

import { useActionState, useId } from "react";
import Link from "next/link";
import { RiGithubFill, RiShieldCheckLine, RiTimeLine } from "@remixicon/react";

import { FormMessage } from "@/components/auth/form-message";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTrigger,
} from "@/components/base/modal/modal";
import { Textarea } from "@/components/base/textarea/textarea";
import { submitClaimApplicationAction } from "@/lib/actions/claims";
import type { ClaimTargetType } from "@/lib/types";

const CLAIM_DESCRIPTION = "该项目或组织还没有绑定到一个帐户上，您可以创建账户或者用已有的账户申请认领。";

export function ClaimPanel({
  displayType,
  targetType,
  targetId,
  targetName,
  detailPath,
  isLoggedIn,
  hasPendingApplication,
  boundOrganizationName,
  boundOrganizationHref,
}: {
  displayType: "project" | "organization";
  targetType: ClaimTargetType;
  targetId: string;
  targetName: string;
  detailPath: string;
  isLoggedIn: boolean;
  hasPendingApplication: boolean;
  boundOrganizationName?: string;
  boundOrganizationHref?: string;
}) {
  const formId = useId();
  const [state, formAction, pending] = useActionState(submitClaimApplicationAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const targetLabel = targetType === "project" ? "项目" : "组织";

  return (
    <section className="rounded-3xl border border-border-button-default bg-background-primary-default p-5">
      <span className="grid size-10 place-items-center rounded-full bg-background-secondary-default text-foreground-icon-secondary">
        <RiShieldCheckLine className="size-5" aria-hidden />
      </span>
      <h2 className="mt-3 text-title-3-semibold text-text-primary">
        该{displayType === "project" ? "项目" : "组织"}还未认领。
      </h2>
      <p className="mt-2 text-body-2-regular leading-relaxed text-text-secondary">{CLAIM_DESCRIPTION}</p>

      {boundOrganizationName && boundOrganizationHref ? (
        <p className="mt-3 rounded-xl bg-background-secondary-default p-3 text-caption-1-regular leading-relaxed text-text-tertiary">
          该项目属于待认领组织{" "}
          <Link href={boundOrganizationHref} className="text-accent-500 hover:underline">
            {boundOrganizationName}
          </Link>
          。认领组织后即可管理其下项目。
        </p>
      ) : null}

      {!isLoggedIn ? (
        <div className="mt-4 grid gap-2">
          <ButtonLink href="/register" className="w-full">
            创建账户
          </ButtonLink>
          <ButtonLink
            href={`/login?next=${encodeURIComponent(detailPath)}`}
            variant="secondary"
            className="w-full"
          >
            使用已有账户申请
          </ButtonLink>
        </div>
      ) : hasPendingApplication || state?.ok ? (
        <p role="status" className="mt-4 flex items-start gap-2 rounded-xl bg-background-secondary-default p-3 text-caption-1-medium leading-relaxed text-text-secondary">
          <RiTimeLine className="mt-0.5 size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden />
          认领申请已提交，管理员审核期间无需重复提交。
        </p>
      ) : (
        <ModalTrigger>
          <Button className="mt-4 w-full">申请认领{targetLabel}</Button>
          <Modal size="lg">
            {({ close }) => (
              <>
                <ModalHeader
                  title={`申请认领${targetLabel}`}
                  description={
                    targetType === "organization"
                      ? `认领「${targetName}」后，您将成为组织创始人，并可管理其下项目。`
                      : `请提供「${targetName}」的认领依据。管理员审核通过后才会绑定到您的账户。`
                  }
                  icon={targetType === "organization" ? RiShieldCheckLine : RiGithubFill}
                  closeLabel="关闭认领申请"
                />
                <ModalBody>
                  {state?.ok ? (
                    <p role="status" className="rounded-xl bg-background-secondary-default p-4 text-body-2-medium text-text-secondary">
                      认领申请已提交，请等待管理员审核。
                    </p>
                  ) : (
                    <form id={formId} action={formAction} className="space-y-4 py-2">
                      <input type="hidden" name="targetType" value={targetType} />
                      <input type="hidden" name="targetId" value={targetId} />
                      <div>
                        <Textarea
                          label="证明信息"
                          name="proof"
                          rows={6}
                          minLength={20}
                          maxLength={2000}
                          showCount
                          isRequired
                          isInvalid={Boolean(errors?.proof)}
                          placeholder="请说明您与该项目或组织的关系，并提供可核验的仓库、发布记录、官网或其他证明。"
                        />
                        {errors?.proof ? (
                          <p className="mt-1 text-caption-1-regular text-text-error-primary">{errors.proof}</p>
                        ) : null}
                      </div>
                      <Input
                        label="GitHub 个人主页"
                        name="githubUrl"
                        type="url"
                        dir="ltr"
                        autoComplete="url"
                        placeholder="https://github.com/username"
                        hint="请填写个人主页，不是仓库地址。"
                        isRequired
                        isInvalid={Boolean(errors?.githubUrl)}
                        errorMessage={errors?.githubUrl}
                      />
                      <FormMessage state={state} />
                    </form>
                  )}
                </ModalBody>
                <ModalFooter>
                  <Button variant="secondary" onClick={close}>
                    {state?.ok ? "完成" : "取消"}
                  </Button>
                  {!state?.ok ? (
                    <Button type="submit" form={formId} disabled={pending}>
                      {pending ? "提交中…" : "提交认领申请"}
                    </Button>
                  ) : null}
                </ModalFooter>
              </>
            )}
          </Modal>
        </ModalTrigger>
      )}
    </section>
  );
}
