import { requireUser } from "@/lib/auth";
import { getDeveloperApplication } from "@/lib/queries/members";
import { PasswordForm, ProfileForm } from "@/components/dashboard/profile-form";
import { VerificationPanel } from "@/components/dashboard/verification-panel";
import { AccountTabs } from "@/components/dashboard/account-tabs";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser("/dashboard/account");
  const params = await searchParams;
  const tab = first(params.tab) ?? "profile";
  const activeTab = ["profile", "verification", "security"].includes(tab) ? tab : "profile";
  const application = await getDeveloperApplication(user.authId);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-caption-1-semibold uppercase tracking-wide text-accent-500">
          Account
        </p>
        <h1 className="mt-1 text-title-1-semibold text-text-primary">账号设置</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          管理公开资料、开发者认证与登录安全。
        </p>
      </div>

      <AccountTabs
        selectedKey={activeTab}
        profile={
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
              <div>
                <p className="text-caption-1-regular text-text-tertiary">登录邮箱</p>
                <p className="mt-0.5 text-body-medium text-text-primary">{user.email ?? "—"}</p>
              </div>
              <p className="text-caption-2-regular text-text-tertiary">邮箱不公开展示</p>
            </div>
            <ProfileForm profile={user.profile} />
          </div>
        }
        verification={<VerificationPanel user={user} application={application} />}
        security={
          <div className="space-y-4">
            <PasswordForm />
            <div className="rounded-2xl border border-border-button-default bg-background-secondary-default p-4 text-caption-1-regular text-text-tertiary">
              修改密码后，其他设备上的登录状态可能失效，需要重新登录。
            </div>
          </div>
        }
      />
    </div>
  );
}
