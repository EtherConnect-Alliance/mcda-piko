import { SiteSettingsForm } from "@/components/dashboard/settings-form";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/queries/settings";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSiteSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">站点设置</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          控制对外阶段、页头公告、联系邮箱与入驻入口。
        </p>
      </div>
      <SectionTabs
        ariaLabel="管理内容"
        tabs={[
          { href: "/dashboard/admin/posts", label: "公告", active: false },
          { href: "/dashboard/admin/taxonomy", label: "分类与状态", active: false },
          { href: "/dashboard/admin/settings", label: "站点设置", active: true },
        ]}
      />
      <SiteSettingsForm settings={settings} />
    </div>
  );
}
