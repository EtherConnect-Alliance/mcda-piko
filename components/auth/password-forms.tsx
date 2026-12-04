"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { FormMessage } from "@/components/auth/form-message";
import {
  GeetestCaptcha,
  type GeetestCaptchaHandle,
  type GeetestValidation,
} from "@/components/auth/geetest-captcha";
import { requestPasswordResetAction, resetPasswordAction } from "@/lib/actions/auth";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const captchaRef = useRef<GeetestCaptchaHandle>(null);
  const [captcha, setCaptcha] = useState<GeetestValidation | null>(null);
  const captchaEnabled = Boolean(process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID);
  const needsReverify = Boolean(captchaEnabled && state && !state.ok && captcha);

  useEffect(() => {
    if (captcha) formRef.current?.requestSubmit();
  }, [captcha]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        if (!captchaEnabled) return;
        if (needsReverify) {
          event.preventDefault();
          return;
        }
        if (!captcha) {
          event.preventDefault();
          captchaRef.current?.show();
        }
      }}
    >
      {captcha ? (
        <>
          <input type="hidden" name="lot_number" value={captcha.lot_number} />
          <input type="hidden" name="captcha_output" value={captcha.captcha_output} />
          <input type="hidden" name="pass_token" value={captcha.pass_token} />
          <input type="hidden" name="gen_time" value={captcha.gen_time} />
        </>
      ) : null}
      <Input
        label="邮箱"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        isRequired
      />
      <GeetestCaptcha ref={captchaRef} onSuccess={setCaptcha} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "发送中…" : "发送重置邮件"}
      </Button>
      <FormMessage state={state} />
      {needsReverify ? (
        <Button
          type="button"
          variant="secondary"
          size="small"
          onClick={() => {
            setCaptcha(null);
            captchaRef.current?.reset();
          }}
        >
          重新完成人机验证
        </Button>
      ) : null}
      <p className="text-center text-caption-1-regular text-text-tertiary">
        想起来了？
        <Link href="/login" className="ms-1 text-accent-500 hover:underline">
          返回登录
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Input
        label="新密码"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="至少 8 位"
        isRequired
        isInvalid={Boolean(errors?.password)}
        errorMessage={errors?.password}
      />
      <Input
        label="确认新密码"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="再次输入新密码"
        isRequired
        isInvalid={Boolean(errors?.confirmPassword)}
        errorMessage={errors?.confirmPassword}
      />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "保存中…" : "保存新密码"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
