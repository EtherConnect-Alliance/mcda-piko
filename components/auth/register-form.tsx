"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { FormMessage } from "@/components/auth/form-message";
import {
  GeetestCaptcha,
  type GeetestCaptchaHandle,
  type GeetestValidation,
} from "@/components/auth/geetest-captcha";
import { registerAction } from "@/lib/actions/auth";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const formRef = useRef<HTMLFormElement>(null);
  const captchaRef = useRef<GeetestCaptchaHandle>(null);
  const [captcha, setCaptcha] = useState<GeetestValidation | null>(null);
  const captchaEnabled = Boolean(process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID);
  const needsReverify = Boolean(captchaEnabled && state && !state.ok && captcha);

  useEffect(() => {
    if (captcha) formRef.current?.requestSubmit();
  }, [captcha]);

  if (state?.ok) return <FormMessage state={state} />;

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
        isInvalid={Boolean(errors?.email)}
        errorMessage={errors?.email}
      />
      <Input
        label="密码"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="至少 8 位"
        isRequired
        isInvalid={Boolean(errors?.password)}
        errorMessage={errors?.password}
      />
      <Input
        label="确认密码"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="再次输入密码"
        isRequired
        isInvalid={Boolean(errors?.confirmPassword)}
        errorMessage={errors?.confirmPassword}
      />

      <div>
        <Checkbox name="acceptTerms" value="on">
          我已阅读并同意
          <Link href="/legal/terms" className="mx-1 text-accent-500 hover:underline">
            用户协议
          </Link>
          与
          <Link href="/legal/privacy" className="mx-1 text-accent-500 hover:underline">
            隐私政策
          </Link>
        </Checkbox>
        {errors?.acceptTerms ? (
          <p className="mt-1 text-caption-1-regular text-text-error-primary">{errors.acceptTerms}</p>
        ) : null}
      </div>

      <GeetestCaptcha ref={captchaRef} onSuccess={setCaptcha} />

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "提交中…" : "注册"}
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
        已有账号？
        <Link href="/login" className="ms-1 text-accent-500 hover:underline">
          登录
        </Link>
      </p>
    </form>
  );
}
