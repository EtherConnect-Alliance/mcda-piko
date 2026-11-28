import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { CompleteProfileForm } from "@/components/auth/complete-profile-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "完善个人信息" };

export default async function CompleteProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/complete-profile")}`);

  return (
    <AuthCard
      title="完善个人信息"
      description="上传头像并设置昵称和个人 ID，完成后即可进入社区。"
    >
      <CompleteProfileForm profile={user.profile} />
    </AuthCard>
  );
}
