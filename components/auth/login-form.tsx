"use client";

import { useActionState } from "react";
import Link from "next/link";

import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { FormMessage } from "@/components/auth/form-message";
import { loginAction, resendConfirmationAction } from "@/lib/actions/auth";

function fieldError(
  state: Awaited<ReturnType<typeof loginAction>> | undefined,
  field: string,
) {
  return state && !state.ok ? state.fieldErrors?.[field] : undefined;
}

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(loginAction, undefined);
  const emailError = fieldError(state, "email");
  const passwordError = fieldError(state, "password");

  return (
    <div className="flex flex-col gap-5">
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <Input
          label="邮箱"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          isRequired
          isInvalid={Boolean(emailError)}
          errorMessage={emailError}
        />
        <Input
          label="密码"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="输入密码"
          isRequired
          isInvalid={Boolean(passwordError)}
          errorMessage={passwordError}
        />
        <div className="flex items-center justify-between gap-3">
          <Link href="/forgot-password" className="text-caption-1-medium text-accent-500 hover:underline">
            忘记密码？
          </Link>
        </div>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "登录中…" : "登录"}
        </Button>
        <FormMessage state={state} />
      </form>

      <details className="rounded-2xl border border-border-button-default bg-background-secondary-default p-3">
        <summary className="cursor-pointer list-none text-caption-1-medium text-text-secondary [&::-webkit-details-marker]:hidden">
          没收到确认邮件？
        </summary>
        <ResendForm />
      </details>

      <p className="text-center text-caption-1-regular text-text-tertiary">
        还没有账号？
        <Link href="/register" className="ms-1 text-accent-500 hover:underline">
          注册
        </Link>
      </p>
    </div>
  );
}

function ResendForm() {
  const [state, formAction, pending] = useActionState(resendConfirmationAction, undefined);

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-3">
      <Input
        label="注册邮箱"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        isRequired
      />
      <Button type="submit" variant="secondary" size="small" disabled={pending}>
        {pending ? "发送中…" : "重新发送确认邮件"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
