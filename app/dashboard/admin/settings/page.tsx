import { SiteSettingsForm } from "@/components/dashboard/settings-form";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { TaxonomyManager } from "@/components/dashboard/taxonomy-manager";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/queries/settings";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const tab = first(params.tab) === "taxonomy" ? "taxonomy" : "settings";
  const settings = await getSiteSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">设置</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          控制站点设置，并维护项目类型与展示状态字典。
        </p>
      </div>
      <SectionTabs
        ariaLabel="设置"
        tabs={[
          { href: "/dashboard/admin/settings", label: "站点设置", active: tab === "settings" },
          {
            href: "/dashboard/admin/settings?tab=taxonomy",
            label: "分类与状态",
            active: tab === "taxonomy",
          },
        ]}
      />
      {tab === "taxonomy" ? <TaxonomyManager /> : <SiteSettingsForm settings={settings} />}
    </div>
  );
}
