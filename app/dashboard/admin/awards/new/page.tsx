import { AwardForm } from "@/components/dashboard/award-form";
import { requireAdmin } from "@/lib/auth";

export default async function NewAwardPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">新建评优</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          配置评优的名称、类型、状态、投票与奖项名称。
        </p>
      </div>
      <AwardForm />
    </div>
  );
}
