"use client";

import { useActionState } from "react";

import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Textarea } from "@/components/base/textarea/textarea";
import { FormMessage } from "@/components/auth/form-message";
import { ImageField } from "@/components/forms/image-field";
import { updateProfileAction, changePasswordAction } from "@/lib/actions/profile";
import type { ProfileLink, ProfileRow } from "@/lib/types";

export function ProfileForm({ profile }: { profile: ProfileRow }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const links: ProfileLink[] = Array.isArray(profile.links) ? profile.links : [];

  return (
    <form action={formAction} className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div>
        <h2 className="text-title-3-semibold text-text-primary">公开资料</h2>
        <p className="mt-1 text-caption-1-regular text-text-tertiary">
          昵称、短名、头像与简介会显示在开发者目录与项目页。
        </p>
      </div>

      <Input
        label="昵称"
        name="displayName"
        defaultValue={profile.display_name}
        isRequired
        isInvalid={Boolean(errors?.displayName)}
        errorMessage={errors?.displayName}
      />
      <Input
        label="短名"
        name="handle"
        defaultValue={profile.handle}
        hint="3–32 位小写字母、数字、下划线或连字符；会用于个人主页地址。"
        isRequired
        isInvalid={Boolean(errors?.handle)}
        errorMessage={errors?.handle}
      />
      <Textarea
        label="简介"
        name="bio"
        defaultValue={profile.bio ?? ""}
        rows={4}
        maxLength={500}
        showCount
        placeholder="介绍一下你在做什么方向的项目。"
      />

      <ImageField
        name="avatarUrl"
        label="头像"
        kind="avatar"
        defaultValue={profile.avatar_url}
        hint="支持 PNG、JPEG、WebP，最大 2MB。"
      />

      <div>
        <p className="text-body-2-medium text-text-primary">个人链接</p>
        <p className="mt-1 text-caption-2-regular text-text-tertiary">最多 5 个，需以 http(s) 开头。</p>
        <div className="mt-2 space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[160px_minmax(0,1fr)]">
              <Input
                aria-label={`链接 ${index + 1} 名称`}
                name="linkLabel"
                defaultValue={links[index]?.label ?? ""}
                placeholder="GitHub / 官网"
              />
              <Input
                aria-label={`链接 ${index + 1} 地址`}
                name="linkUrl"
                defaultValue={links[index]?.url ?? ""}
                placeholder="https://"
              />
            </div>
          ))}
        </div>
      </div>

      <FormMessage state={state} toastSuccess />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "保存中…" : "保存资料"}
        </Button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
      <div>
        <h2 className="text-title-3-semibold text-text-primary">修改密码</h2>
        <p className="mt-1 text-caption-1-regular text-text-tertiary">修改后请使用新密码重新登录其他设备。</p>
      </div>
      <Input
        label="新密码"
        name="password"
        type="password"
        autoComplete="new-password"
        isRequired
        isInvalid={Boolean(errors?.password)}
        errorMessage={errors?.password}
      />
      <Input
        label="确认新密码"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        isRequired
        isInvalid={Boolean(errors?.confirmPassword)}
        errorMessage={errors?.confirmPassword}
      />
      <FormMessage state={state} toastSuccess />
      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "保存中…" : "更新密码"}
        </Button>
      </div>
    </form>
  );
}
