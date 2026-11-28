import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { ButtonLink } from "@/components/base/buttons/button";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "重置密码" };

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <AuthCard
        title="重置链接无效"
        description="该重置链接已失效或已在其他设备打开。请重新申请一封重置邮件。"
      >
        <div className="flex flex-col gap-2">
          <ButtonLink href="/forgot-password">重新申请重置邮件</ButtonLink>
          <Link href="/login" className="text-center text-caption-1-regular text-text-tertiary hover:text-text-primary">
            返回登录
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="设置新密码"
      description="设置一个新的登录密码。保存后需要使用新密码重新登录。"
      footer="如果你没有申请重置密码，请立即联系联盟管理员。"
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
