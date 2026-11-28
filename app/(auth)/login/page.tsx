import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "登录" };

const ERROR_MESSAGES: Record<string, string> = {
  suspended: "该账号已被停用，请联系联盟管理员。",
  missing_code: "登录链接缺少必要参数，请重新发起登录。",
  access_denied: "登录请求被拒绝，请重试。",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const rawNext = first(params.next) ?? "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const error = first(params.error) ?? "";
  const reset = first(params.reset) === "1";

  const user = await getCurrentUser();
  if (user) redirect(next);

  const errorMessage = ERROR_MESSAGES[error] ?? (error ? decodeURIComponent(error) : "");

  return (
    <AuthCard
      title="登录 MCDA"
      description="使用注册邮箱登录。若邮箱尚未确认，请先点击确认邮件中的链接。"
      footer="登录即表示你同意联盟的用户协议与隐私政策。"
    >
      {reset ? (
        <p className="mb-4 rounded-xl border border-status-lime-text/20 bg-status-lime-background px-3 py-2 text-caption-1-medium text-status-lime-text">
          密码已更新，请使用新密码登录。
        </p>
      ) : null}
      {errorMessage ? (
        <p className="mb-4 rounded-xl border border-status-rose-text/20 bg-status-rose-background px-3 py-2 text-caption-1-medium text-status-rose-text">
          {errorMessage}
        </p>
      ) : null}
      <LoginForm next={next} />
    </AuthCard>
  );
}
