import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/password-forms";

export const metadata: Metadata = { title: "找回密码" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="找回密码"
      description="输入注册邮箱，我们会发送一封重置密码的邮件。为避免泄露账号信息，无论邮箱是否存在都会显示相同提示。"
      footer="如果长时间没有收到邮件，请检查垃圾邮件箱或联系联盟管理员。"
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
