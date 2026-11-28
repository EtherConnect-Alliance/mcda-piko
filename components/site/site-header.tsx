import Link from "next/link";
import { RiArrowDownSLine, RiShieldStarLine } from "@remixicon/react";

import { Avatar } from "@/components/base/avatar/avatar";
import { ButtonLink } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { Logo } from "@/components/brand/logo";
import { NavLink } from "@/components/site/nav-link";
import { MobileNav } from "@/components/site/mobile-nav";
import { logoutAction } from "@/lib/actions/auth";
import { isAdmin } from "@/lib/auth";
import type { CurrentUser } from "@/lib/auth";
import { NAV_ITEMS, ROLE_LABELS } from "@/lib/constants";
import { initials } from "@/lib/format";

function UserMenu({ user }: { user: CurrentUser }) {
  return (
    <details className="group relative">
      <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-full border border-border-button-default bg-background-primary-default ps-1 pe-2 outline-none transition-colors hover:bg-background-secondary-default focus-visible:ring-2 focus-visible:ring-border-focus-ring [&::-webkit-details-marker]:hidden">
        <Avatar
          size="sm"
          src={user.profile.avatar_url ?? undefined}
          initials={initials(user.profile.display_name)}
          alt={user.profile.display_name}
        />
        <span className="hidden max-w-28 truncate text-body-medium text-text-primary sm:block">
          {user.profile.display_name}
        </span>
        <RiArrowDownSLine className="size-4 text-foreground-icon-tertiary transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="absolute end-0 top-full z-60 mt-2 w-64 overflow-hidden rounded-xl border border-border-button-default bg-background-primary-default p-1.5 shadow-dropdown">
        <div className="px-2.5 py-2">
          <p className="truncate text-body-medium text-text-primary">{user.profile.display_name}</p>
          <p className="truncate text-caption-1-regular text-text-tertiary">@{user.profile.handle}</p>
          <div className="mt-2">
            <Chip variant="caption" color={user.profile.role === "admin" ? "purple" : user.profile.role === "developer" ? "blue" : "neutral"}>
              {ROLE_LABELS[user.profile.role]}
            </Chip>
          </div>
        </div>
        <div className="my-1 h-px bg-separator-border" />
        <nav className="flex flex-col" aria-label="账号菜单">
          <Link href="/dashboard" className="rounded-lg px-2.5 py-2 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary">
            控制台
          </Link>
          <Link href="/dashboard/projects" className="rounded-lg px-2.5 py-2 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary">
            我的项目
          </Link>
          <Link href="/dashboard/organizations" className="rounded-lg px-2.5 py-2 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary">
            我的组织
          </Link>
          <Link href="/dashboard/account" className="rounded-lg px-2.5 py-2 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary">
            账号设置
          </Link>
          {isAdmin(user) ? (
            <Link href="/dashboard/admin" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary">
              <RiShieldStarLine className="size-4" aria-hidden />
              管理后台
            </Link>
          ) : null}
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full rounded-lg px-2.5 py-2 text-start text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary"
            >
              退出登录
            </button>
          </form>
        </nav>
      </div>
    </details>
  );
}

export function SiteHeader({ user }: { user: CurrentUser | null }) {
  return (
    <header className="sticky top-0 z-50">
      <div className="border-b border-separator-border bg-background-full/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-6">
          <Logo />

          <nav className="ms-4 hidden items-center gap-4 lg:flex" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} />
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-2">
            {user ? (
              <>
                <ButtonLink href="/dashboard/projects/new" size="small" className="hidden sm:inline-flex">
                  发布项目
                </ButtonLink>
                <UserMenu user={user} />
              </>
            ) : (
              <>
                <ButtonLink href="/login" variant="ghost" size="small" className="hidden sm:inline-flex">
                  登录
                </ButtonLink>
                <ButtonLink href="/register" size="small" className="hidden sm:inline-flex">
                  注册
                </ButtonLink>
              </>
            )}
            <ThemeToggle appearance="segmented" size="small" className="hidden sm:inline-flex" />
            <div className="lg:hidden">
              <MobileNav dashboardHref={user ? "/dashboard" : undefined} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
