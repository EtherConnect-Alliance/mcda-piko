import type { Metadata } from "next";

import { Button } from "@/components/base/buttons/button";
import { ButtonLink } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { MemberCard } from "@/components/members/member-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/section";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { MEMBER_LIST_PAGE_SIZE } from "@/lib/constants";
import { getMembers } from "@/lib/queries/members";

export const metadata: Metadata = {
  title: "开发者目录",
  description: "浏览 MCDA 已认证的第三方开发者与他们的项目。",
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function MembersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const q = first(params.q) ?? "";
  const page = Number.parseInt(first(params.page) ?? "1", 10) || 1;

  const result = await getMembers({ q, page, pageSize: MEMBER_LIST_PAGE_SIZE });

  return (
    <div>
      <PageHeader
        eyebrow="Members"
        title="开发者目录"
        description="通过开发者认证的成员会出现在这里。未认证账号不进入公开目录，也不展示其个人资料。"
        actions={
          <ButtonLink href="/dashboard/verification" size="small">
            申请开发者认证
          </ButtonLink>
        }
      />

      <div className="mx-auto max-w-7xl px-6 py-8 sm:py-10">
        <form action="/members" method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-sm">
            <Input name="q" defaultValue={q} placeholder="搜索昵称、短名或简介" aria-label="搜索开发者" />
          </div>
          <Button type="submit" size="small">
            搜索
          </Button>
          {q ? (
            <ButtonLink href="/members" variant="ghost" size="small">
              清除
            </ButtonLink>
          ) : null}
        </form>

        <p className="mt-6 text-body-2-regular text-text-tertiary">
          共 <span className="text-text-primary">{result.total}</span> 位开发者
        </p>

        {result.items.length > 0 ? (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((profile) => (
                <MemberCard key={profile.id} profile={profile} />
              ))}
            </div>
            <PaginationNav
              basePath="/members"
              searchParams={params}
              page={result.page}
              totalPages={result.totalPages}
            />
          </>
        ) : (
          <div className="mt-4">
            <EmptyState
              title={q ? "没有匹配的开发者" : "还没有公开的开发者"}
              description={
                q ? "换一个关键词试试。" : "注册账号并申请开发者认证，就会出现在这里。"
              }
              action={<ButtonLink href="/register">注册账号</ButtonLink>}
            />
          </div>
        )}
      </div>
    </div>
  );
}
