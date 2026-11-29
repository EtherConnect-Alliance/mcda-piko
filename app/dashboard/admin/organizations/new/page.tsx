import { CreateOrganizationForm } from "@/components/dashboard/organization-form";
import { requireAdmin } from "@/lib/auth";

export default async function NewUnclaimedOrganizationPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">创建待认领组织</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          预建公开组织资料，不绑定任何账户。创建后可在组织详情页提交认领申请。
        </p>
      </div>
      <CreateOrganizationForm unclaimed />
    </div>
  );
}
