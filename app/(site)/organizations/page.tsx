import type { Metadata } from "next";

import { Button } from "@/components/base/buttons/button";
import { ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { OrganizationCard } from "@/components/organizations/organization-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/section";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { ORG_LIST_PAGE_SIZE } from "@/lib/constants";
import { getOrganizations } from "@/lib/queries/organizations";

export const metadata: Metadata = {
  title: "组织目录",
  description: "浏览 MCDA 中由开发者发起的技术组织，以及它们维护的项目。",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const q = first(params.q) ?? "";
  const page = Number.parseInt(first(params.page) ?? "1", 10) || 1;

  const result = await getOrganizations({ q, page, pageSize: ORG_LIST_PAGE_SIZE });

  return (
    <div>
      <PageHeader
        eyebrow="Organizations"
        title="组织目录"
        description="组织由已认证开发者发起，经联盟审核后公开。组织可以邀请其他开发者加入，并以组织身份发布项目。"
        actions={
          <ButtonLink href="/dashboard/organizations/new" size="small">
            创建组织
          </ButtonLink>
        }
      />

      <div className="mx-auto max-w-7xl px-6 py-8 sm:py-10">
        <form action="/organizations" method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-sm">
            <Input name="q" defaultValue={q} placeholder="搜索组织名称或简介" aria-label="搜索组织" />
          </div>
          <Button type="submit" size="small">
            搜索
          </Button>
          {q ? (
            <ButtonLink href="/organizations" variant="ghost" size="small">
              清除
            </ButtonLink>
          ) : null}
        </form>

        <p className="mt-6 text-body-2-regular text-text-tertiary">
          共 <span className="text-text-primary">{result.total}</span> 个组织
        </p>

        {result.items.length > 0 ? (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((organization) => (
                <OrganizationCard
                  key={organization.id}
                  organization={organization}
                  memberCount={result.memberCounts[organization.id] ?? 0}
                />
              ))}
            </div>
            <PaginationNav
              basePath="/organizations"
              searchParams={params}
              page={result.page}
              totalPages={result.totalPages}
            />
          </>
        ) : (
          <div className="mt-4">
            <EmptyState
              title={q ? "没有匹配的组织" : "还没有公开组织"}
              description={
                q ? "换一个关键词试试。" : "认证开发者可以申请创建组织，审核通过后会出现在这里。"
              }
              action={<ButtonLink href="/dashboard/organizations/new">创建组织</ButtonLink>}
            />
          </div>
        )}
      </div>
    </div>
  );
}
