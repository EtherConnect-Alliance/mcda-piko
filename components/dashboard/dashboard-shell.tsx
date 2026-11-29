"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  RiArticleLine,
  RiDashboardLine,
  RiFileList3Line,
  RiFolderShield2Line,
  RiInboxUnarchiveLine,
  RiMenuLine,
  RiTeamLine,
  RiUser3Line,
} from "@remixicon/react";

import {
  DashboardSidebar,
  type DashboardNavItem,
  type DashboardSidebarUser,
} from "@/components/application/dashboard/dashboard-sidebar";
import { Button } from "@/components/base/buttons/button";
import { Drawer, DrawerTrigger } from "@/components/base/drawer/drawer";
import { LogoMark } from "@/components/brand/logo";

export interface DashboardCounts {
  invitations: number;
  pendingReviews: number;
}

function selectedKey(pathname: string, items: DashboardNavItem[]) {
  const matches = items
    .filter((item) => {
      const paths = [item.href, ...(item.match ?? [])].filter(Boolean) as string[];
      return paths.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
      );
    })
    .sort((a, b) => {
      const longest = (item: DashboardNavItem) =>
        Math.max(
          0,
          ...[item.href, ...(item.match ?? [])]
            .filter(Boolean)
            .map((path) => (path as string).length),
        );
      return longest(b) - longest(a);
    });
  return matches[0]?.key ?? "overview";
}

export function DashboardShell({
  user,
  isAdmin,
  counts,
  announcement,
  children,
}: {
  user: DashboardSidebarUser;
  isAdmin: boolean;
  counts: DashboardCounts;
  announcement: { slug: string; title: string; description: string | null } | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const items: DashboardNavItem[] = [
    { key: "overview", label: "概览", icon: RiDashboardLine, href: "/dashboard" },
    { key: "projects", label: "项目", icon: RiFileList3Line, href: "/dashboard/projects" },
    {
      key: "organizations",
      label: "组织",
      icon: RiTeamLine,
      href: "/dashboard/organizations",
      match: ["/dashboard/invitations"],
      badge: counts.invitations > 0 ? counts.invitations : undefined,
    },
    {
      key: "account",
      label: "账号",
      icon: RiUser3Line,
      href: "/dashboard/account",
      match: ["/dashboard/profile", "/dashboard/verification"],
    },
    ...(isAdmin
      ? [
          {
            key: "admin-overview",
            label: "管理概览",
            icon: RiFolderShield2Line,
            href: "/dashboard/admin",
            section: "管理",
          },
          {
            key: "admin-review",
            label: "审核",
            icon: RiInboxUnarchiveLine,
            href: "/dashboard/admin/applications",
            match: [
              "/dashboard/admin/organizations",
              "/dashboard/admin/projects",
              "/dashboard/admin/claims",
            ],
            badge: counts.pendingReviews > 0 ? counts.pendingReviews : undefined,
          },
          { key: "admin-users", label: "用户", icon: RiUser3Line, href: "/dashboard/admin/users" },
          {
            key: "admin-content",
            label: "内容",
            icon: RiArticleLine,
            href: "/dashboard/admin/posts",
            match: ["/dashboard/admin/taxonomy", "/dashboard/admin/settings"],
          },
        ]
      : []),
  ];

  const selected = selectedKey(pathname, items);

  return (
    <div className="flex min-h-screen w-full bg-background-full">
      <aside className="sticky top-0 hidden h-screen shrink-0 p-3 lg:block">
        <DashboardSidebar
          user={user}
          items={items}
          selected={selected}
          isAdmin={isAdmin}
          announcement={
            announcement
              ? {
                  ...announcement,
                  href: `/blog/${announcement.slug}`,
                }
              : undefined
          }
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-separator-border bg-background-primary-default/95 px-4 backdrop-blur-md lg:hidden">
          <DrawerTrigger>
            <Button iconOnly variant="ghost" leadingIcon={RiMenuLine} aria-label="打开控制台导航" />
            <Drawer placement="start" size="sm" aria-label="控制台导航" className="p-0">
              {({ close }) => (
                <DashboardSidebar
                  mobile
                  user={user}
                  items={items}
                  selected={selected}
                  isAdmin={isAdmin}
                  announcement={
                    announcement
                      ? {
                          ...announcement,
                          href: `/blog/${announcement.slug}`,
                        }
                      : undefined
                  }
                  onClose={close}
                  fluid
                />
              )}
            </Drawer>
          </DrawerTrigger>
          <Link href="/dashboard" className="inline-flex items-center gap-2">
            <LogoMark className="h-7" />
            <span className="text-title-3-semibold text-text-primary">MCDA</span>
            <span className="text-caption-1-regular text-text-tertiary">控制台</span>
          </Link>
          <Link
            href="/"
            className="ms-auto text-caption-1-medium text-text-tertiary hover:text-text-primary"
          >
            返回官网
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
