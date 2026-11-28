"use client";

import { useActionState } from "react";

import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { FormMessage } from "@/components/auth/form-message";
import { ImageField } from "@/components/forms/image-field";
import { completeProfileAction } from "@/lib/actions/profile";
import type { ProfileRow } from "@/lib/types";

export function CompleteProfileForm({ profile }: { profile: ProfileRow }) {
  const [state, formAction, pending] = useActionState(completeProfileAction, undefined);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <ImageField
        name="avatarUrl"
        label="头像（必填）"
        kind="avatar"
        defaultValue={profile.avatar_url}
        errorMessage={errors?.avatarUrl}
        hint="支持 PNG、JPEG、WebP，最大 2MB。"
      />
      <Input
        label="昵称"
        name="displayName"
        autoComplete="nickname"
        defaultValue={profile.display_name}
        isRequired
        isInvalid={Boolean(errors?.displayName)}
        errorMessage={errors?.displayName}
      />
      <Input
        label="个人 ID"
        name="handle"
        autoComplete="username"
        defaultValue={profile.handle}
        hint="3–32 位小写字母、数字、下划线或连字符，用于个人主页地址。"
        isRequired
        isInvalid={Boolean(errors?.handle)}
        errorMessage={errors?.handle}
      />
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "保存中…" : "保存并继续"}
      </Button>
    </form>
  );
}
