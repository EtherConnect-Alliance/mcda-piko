import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "注册" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <AuthCard
      title="注册 MCDA"
      description="确认邮箱后，继续设置头像、昵称与个人 ID。完成开发者认证后即可发布项目、创建组织。"
      footer="我们不会向第三方出售你的信息。邮箱仅用于登录、确认与必要的账号通知。"
    >
      <RegisterForm />
    </AuthCard>
  );
}
