import { AdminDeveloperApplications } from "@/components/dashboard/admin-developer-applications";
import { AdminUsersTable } from "@/components/dashboard/admin-users-table";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { ADMIN_LIST_PAGE_SIZE } from "@/lib/constants";
import { requireAdmin } from "@/lib/auth";
import { getAdminUsers } from "@/lib/queries/admin";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const tab = first(params.tab) === "applications" ? "applications" : "users";

  if (tab === "applications") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">用户管理</h1>
          <p className="mt-1 text-body-2-regular text-text-secondary">
            管理成员账号与开发者认证申请。
          </p>
        </div>
        <SectionTabs
          ariaLabel="用户管理"
          tabs={[
            { href: "/dashboard/admin/users", label: "用户列表", active: false },
            {
              href: "/dashboard/admin/users?tab=applications",
              label: "开发者认证",
              active: true,
            },
          ]}
        />
        <AdminDeveloperApplications />
      </div>
    );
  }

  const q = first(params.q) ?? "";
  const page = Math.max(1, Number.parseInt(first(params.page) ?? "1", 10) || 1);
  const result = await getAdminUsers({ q, page, pageSize: ADMIN_LIST_PAGE_SIZE });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">用户管理</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          搜索并调整成员角色、停用或恢复账号。邮箱仅管理员可见。
        </p>
      </div>

      <SectionTabs
        ariaLabel="用户管理"
        tabs={[
          { href: "/dashboard/admin/users", label: "用户列表", active: true },
          {
            href: "/dashboard/admin/users?tab=applications",
            label: "开发者认证",
            active: false,
          },
        ]}
      />

      <form
        action="/dashboard/admin/users"
        method="get"
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
      >
        <div className="w-full sm:max-w-sm">
          <Input name="q" defaultValue={q} placeholder="搜索邮箱、短名或昵称" aria-label="搜索用户" />
        </div>
        <Button type="submit" size="small">
          搜索
        </Button>
      </form>

      <p className="text-body-2-regular text-text-tertiary">
        共 <span className="text-text-primary">{result.total}</span> 个用户
      </p>

      {result.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-8 text-center text-body-2-regular text-text-tertiary">
          没有匹配的用户。
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default">
            <AdminUsersTable users={result.items} />
          </div>
          <PaginationNav
            basePath="/dashboard/admin/users"
            searchParams={params}
            page={result.page}
            totalPages={result.totalPages}
          />
        </>
      )}
    </div>
  );
}
