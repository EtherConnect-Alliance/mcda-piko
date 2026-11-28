import { ButtonLink } from "@/components/base/buttons/button";
import { CreateOrganizationForm } from "@/components/dashboard/organization-form";
import { requireDeveloper, isDeveloper } from "@/lib/auth";

export default async function NewOrganizationPage() {
  const user = await requireDeveloper();

  if (!isDeveloper(user)) {
    return (
      <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <h1 className="text-title-2-semibold text-text-primary">需要开发者认证</h1>
        <p className="mt-2 text-body-2-regular text-text-secondary">
          通过开发者认证后才能申请创建组织。
        </p>
        <ButtonLink href="/dashboard/verification" size="small" className="mt-4">
          去认证
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">创建组织</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          组织由已认证开发者发起。提交后进入待审核状态；通过后组织主页公开，可以邀请其他开发者加入。
        </p>
      </div>
      <CreateOrganizationForm />
    </div>
  );
}
