"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  RiArrowDownSLine,
  RiArrowLeftLine,
  RiCloseLine,
  RiFolderShield2Line,
  RiLogoutBoxRLine,
  RiSearchLine,
  RiSettings3Line,
  RiSideBarFill,
  RiUser3Line,
} from "@remixicon/react";

import { Avatar } from "@/components/base/avatar/avatar";
import { Announcement } from "@/components/base/announcement/announcement";
import { Counter } from "@/components/base/badges/counter";
import { CloseButton } from "@/components/base/buttons/close-button";
import {
  Dropdown,
  DropdownDivider,
  DropdownGroup,
  DropdownItem,
  DropdownPopover,
  DropdownTrigger,
} from "@/components/base/dropdown/dropdown";
import { Kbd } from "@/components/base/kbd/kbd";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import { ScrollFade, useScrollFade } from "@/components/foundations/scroll-fade/scroll-fade";
import { LogoMark } from "@/components/brand/logo";
import { cx } from "@/utils/cx";

/**
 * MCDA dashboard sidebar, built on BoardUI's Sidebar
 * (https://www.boardui.com/zh-hans/components/sidebar).
 *
 * It keeps the component's floating 260px panel, 60px collapsed rail, morphing
 * labels, quick-search filter, selected nav fill, theme control and keyboard
 * shortcut. The demo workspace switcher / team menu / settings modal are
 * replaced with the signed-in member, our navigation and account actions.
 */

type IconComponent = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export interface DashboardNavItem {
  key: string;
  label: string;
  icon: IconComponent;
  href?: string;
  badge?: string | number;
  /** Optional group heading rendered above this row when it changes. */
  section?: string;
  /** Extra paths that should keep this row selected. */
  match?: string[];
}

export interface DashboardSidebarUser {
  displayName: string;
  handle: string;
  avatarUrl?: string | null;
  initials: string;
  roleLabel: string;
}

export interface DashboardSidebarProps {
  user: DashboardSidebarUser;
  items: DashboardNavItem[];
  selected: string;
  isAdmin?: boolean;
  announcement?: {
    title: string;
    description: string | null;
    href: string;
  };
  mobile?: boolean;
  onClose?: () => void;
  fluid?: boolean;
  showThemeToggle?: boolean;
  flat?: boolean;
  className?: string;
}

function Collapsible({
  collapsed,
  children,
  className,
}: {
  collapsed: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "flex min-w-0 items-center overflow-hidden transition-[max-width,opacity,filter] duration-300 ease-in-out",
        collapsed ? "max-w-0 opacity-0 blur-[3px]" : "max-w-full opacity-100 blur-0",
        className,
      )}
    >
      {children}
    </span>
  );
}

function NavItem({
  icon: Icon,
  label,
  badge,
  isSelected = false,
  collapsed = false,
  href = "#",
}: {
  icon: IconComponent;
  label: string;
  badge?: ReactNode;
  isSelected?: boolean;
  collapsed?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      aria-current={isSelected ? "page" : undefined}
      aria-label={label}
      title={collapsed ? label : undefined}
      className={cx(
        "flex items-center justify-between overflow-hidden rounded-2lg p-2",
        "transition-[width,background-color] duration-300 ease-in-out",
        "outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        collapsed ? "w-9" : "w-full",
        isSelected
          ? "bg-linear-to-b from-accent-500 to-accent-600 shadow-nav-selected"
          : "hover:bg-background-secondary-hover",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon
          className={cx(
            "size-5 shrink-0",
            isSelected ? "text-white" : "text-foreground-icon-secondary",
          )}
          aria-hidden
        />
        <Collapsible collapsed={collapsed}>
          <span
            className={cx(
              "text-body-medium whitespace-nowrap",
              isSelected ? "text-white" : "text-text-secondary",
            )}
          >
            {label}
          </span>
        </Collapsible>
      </span>
      {badge !== undefined ? (
        <Collapsible collapsed={collapsed}>
          <Counter color={isSelected ? "primary" : "neutral"}>{badge}</Counter>
        </Collapsible>
      ) : null}
    </Link>
  );
}

function NavRows({
  items,
  query,
  selected,
  collapsed,
}: {
  items: DashboardNavItem[];
  query: string;
  selected: string;
  collapsed: boolean;
}) {
  const normalized = query.trim().toLocaleLowerCase();
  const shown = normalized
    ? items.filter((item) => item.label.toLocaleLowerCase().includes(normalized))
    : items;

  if (shown.length === 0 && !collapsed) {
    return (
      <p className="px-2 py-3 text-body-regular text-text-tertiary">没有匹配的导航项</p>
    );
  }

  return shown.map((item, index) => {
    const showSection =
      !collapsed && item.section && item.section !== shown[index - 1]?.section;

    return (
      <div key={item.key} className="flex w-full flex-col gap-1">
        {showSection ? (
          <>
            {index > 0 ? <div className="my-1 h-px bg-separator-border" /> : null}
            <p className="px-2 pt-1 text-caption-2-semibold uppercase tracking-wide text-text-tertiary">
              {item.section}
            </p>
          </>
        ) : null}
        <NavItem
          icon={item.icon}
          label={item.label}
          href={item.href}
          isSelected={selected === item.key}
          collapsed={collapsed}
          badge={item.badge}
        />
      </div>
    );
  });
}

export function DashboardSidebar({
  user,
  items,
  selected,
  isAdmin = false,
  announcement,
  mobile = false,
  onClose,
  fluid = false,
  showThemeToggle = true,
  flat = false,
  className,
}: DashboardSidebarProps) {
  const router = useRouter();
  const scrollFade = useScrollFade();
  const [collapsedState, setCollapsedState] = useState(false);
  const [searchActive, setSearchActive] = useState(false);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const searchFieldRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const collapsed = mobile ? false : collapsedState;

  const activateSearch = useCallback(() => {
    if (!mobile) setCollapsedState(false);
    setSearchActive(true);
  }, [mobile]);

  const deactivateSearch = useCallback((restoreFocus: boolean) => {
    setQuery("");
    setSearchActive(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => searchTriggerRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    if (!searchActive) return;
    const frame = window.requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [searchActive]);

  useEffect(() => {
    if (!searchActive) return;

    const onOutsideClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && searchFieldRef.current?.contains(target)) return;
      deactivateSearch(false);
    };

    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, [searchActive, deactivateSearch]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if (event.key.toLocaleLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        activateSearch();
      }
    };

    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [activateSearch]);

  return (    <aside
      className={cx(
        "flex h-full shrink-0 flex-col justify-between overflow-hidden",
        flat
          ? "bg-background-full"
          : "rounded-3xl border border-border-button-white bg-background-secondary-default shadow-sidebar",
        "transition-[width] duration-300 ease-in-out",
        collapsed
          ? "w-[60px] px-[11px] py-3"
          : fluid
            ? "w-full p-3 lg:w-[260px]"
            : "w-[260px] p-3",
        className,
      )}
    >
      <div className="flex w-full shrink-0 items-center justify-between gap-2 pb-3">
        <Link
          href="/dashboard"
          aria-label="MCDA 控制台"
          className="flex min-w-0 items-center gap-2 rounded-2xl py-1 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <LogoMark className={collapsed ? "h-4" : "h-6"} />
          <Collapsible collapsed={collapsed} className="flex-col items-start gap-0">
            <span className="text-title-3-semibold leading-none text-text-primary">Console</span>
          </Collapsible>
        </Link>

        {mobile ? (
          <button
            type="button"
            aria-label="关闭侧边栏"
            onClick={onClose}
            className="cursor-pointer p-1 text-foreground-icon-secondary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiCloseLine className="size-5" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
            aria-expanded={!collapsed}
            onClick={() => {
              if (!collapsedState) deactivateSearch(false);
              setCollapsedState(!collapsedState);
            }}
            className={cx(
              "cursor-pointer p-1 text-foreground-icon-secondary outline-none transition-transform duration-300 ease-in-out focus-visible:ring-2 focus-visible:ring-border-focus-ring",
              collapsed && "flex w-9 items-center justify-center",
            )}
          >
            <RiSideBarFill
              className={cx(
                "size-5 transition-transform duration-300 ease-in-out",
                collapsed ? "rtl:-scale-x-100" : "-scale-x-100 rtl:scale-x-100",
              )}
              aria-hidden
            />
          </button>
        )}
      </div>

      <div className="-m-2 relative min-h-0 flex-1">
        <div
          onScroll={scrollFade.onScroll}
          className="flex h-full w-full flex-col gap-3 overflow-y-auto p-2 [scrollbar-width:none]"
        >
        <div className="flex w-full flex-col gap-3">
          {/* Quick search filters the navigation */}
          {!flat &&
            (searchActive && !collapsed ? (
              <div
                ref={searchFieldRef}
                className="flex w-full items-center gap-2 rounded-full bg-background-tertiary-default py-2 pe-2.5 ps-2 ring-2 ring-inset ring-border-button-active transition-[background-color,box-shadow] duration-[var(--input-transition-ms)] ease"
              >
                <RiSearchLine className="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden />
                <input
                  ref={searchInputRef}
                  type="search"
                  aria-label="筛选控制台导航"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      deactivateSearch(true);
                    }
                  }}
                  placeholder="搜索导航…"
                  className="min-w-0 flex-1 bg-transparent text-body-medium text-text-primary outline-none placeholder:text-text-tertiary"
                />
                <CloseButton
                  size="2xs"
                  aria-label="清除导航搜索"
                  onClick={() => deactivateSearch(true)}
                  className="bg-background-tertiary-hover"
                />
              </div>
            ) : (
              <button
                ref={searchTriggerRef}
                type="button"
                aria-label="快速搜索"
                title={collapsed ? "快速搜索" : undefined}
                onClick={activateSearch}
                className={cx(
                  "flex cursor-pointer items-center gap-2 p-2 hover:bg-background-tertiary-hover/55",
                  "transition-[width,border-radius,background-color] duration-300 ease-in-out",
                  collapsed
                    ? "w-9 justify-center rounded-full bg-background-tertiary-default"
                    : "w-full rounded-full bg-background-tertiary-default",
                )}
              >
                <span className={cx("flex min-w-0 items-center gap-2", !collapsed && "flex-1")}>
                  <RiSearchLine className="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden />
                  <Collapsible collapsed={collapsed}>
                    <span className="text-body-medium whitespace-nowrap text-text-secondary">
                      快速搜索
                    </span>
                  </Collapsible>
                </span>
                <Collapsible collapsed={collapsed}>
                  <Kbd>⌘K</Kbd>
                </Collapsible>
              </button>
            ))}

          <nav
            aria-label="控制台主导航"
            className={cx("flex w-full flex-col gap-1", !collapsed && "px-0.5")}
          >
            <NavRows items={items} query={query} selected={selected} collapsed={collapsed} />
          </nav>
        </div>
        </div>
        <ScrollFade
          progress={scrollFade.progress}
          surfaceClassName={flat ? "from-background-full" : "from-background-secondary-default"}
        />
      </div>

      <div className="flex w-full shrink-0 flex-col gap-3 pt-3">
        {announcement && !collapsed ? (
          <div className="flex flex-col gap-2 px-0.5">
            <Announcement
              title={announcement.title}
              description={announcement.description ?? undefined}
              actionLabel="查看公告"
              onAction={() => router.push(announcement.href)}
              dismissible
              closeLabel="关闭公告"
            />
            {isAdmin ? (
              <Link
                href="/dashboard/admin/posts/new"
                className="px-2 text-caption-1-medium text-accent-500 hover:underline"
              >
                管理公告与变更
              </Link>
            ) : null}
          </div>
        ) : null}

        <Dropdown isOpen={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownTrigger
            aria-label="账号菜单"
            className={cx(
              "flex items-center gap-2 rounded-2lg p-2 text-start transition-colors",
              "hover:bg-background-secondary-hover",
              collapsed ? "w-9 justify-center" : "w-full",
            )}
          >
            <Avatar
              size="md"
              src={user.avatarUrl ?? undefined}
              initials={user.initials}
              alt={user.displayName}
            />
            <Collapsible collapsed={collapsed} className="min-w-0 flex-1 flex-col items-start gap-0">
              <span className="max-w-[140px] truncate text-body-medium text-text-primary">
                {user.displayName}
              </span>
              <span className="max-w-[140px] truncate text-caption-2-regular text-text-tertiary">
                @{user.handle} · {user.roleLabel}
              </span>
            </Collapsible>
            <Collapsible collapsed={collapsed}>
              <RiArrowDownSLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
            </Collapsible>
          </DropdownTrigger>

          <DropdownPopover
            aria-label="账号菜单"
            placement="top start"
            className="w-[260px]"
          >
            <DropdownGroup label="账号">
              <DropdownItem
                onSelect={() => {
                  setMenuOpen(false);
                  if (mobile) onClose?.();
                  router.push("/dashboard/profile");
                }}
              >
                <RiUser3Line className="size-5 text-foreground-icon-secondary" aria-hidden />
                <span className="text-body-medium text-text-secondary">我的资料</span>
              </DropdownItem>
              <DropdownItem
                onSelect={() => {
                  setMenuOpen(false);
                  if (mobile) onClose?.();
                  router.push("/dashboard/account");
                }}
              >
                <RiSettings3Line className="size-5 text-foreground-icon-secondary" aria-hidden />
                <span className="text-body-medium text-text-secondary">账号设置</span>
              </DropdownItem>
              {isAdmin ? (
                <DropdownItem
                  onSelect={() => {
                    setMenuOpen(false);
                    if (mobile) onClose?.();
                    router.push("/dashboard/admin");
                  }}
                >
                  <RiFolderShield2Line
                    className="size-5 text-foreground-icon-secondary"
                    aria-hidden
                  />
                  <span className="text-body-medium text-text-secondary">管理后台</span>
                </DropdownItem>
              ) : null}
            </DropdownGroup>

            <DropdownDivider />

            {showThemeToggle ? <ThemeToggle className="w-full" /> : null}

            <DropdownDivider />

            <DropdownGroup>
              <DropdownItem
                onSelect={() => {
                  setMenuOpen(false);
                  if (mobile) onClose?.();
                  router.push("/");
                }}
              >
                <RiArrowLeftLine className="size-5 text-foreground-icon-secondary" aria-hidden />
                <span className="text-body-medium text-text-secondary">返回官网</span>
              </DropdownItem>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 rounded-2lg p-2 text-start text-body-medium text-text-secondary transition-colors hover:bg-background-secondary-hover"
                >
                  <RiLogoutBoxRLine
                    className="size-5 text-foreground-icon-secondary"
                    aria-hidden
                  />
                  退出登录
                </button>
              </form>
            </DropdownGroup>
          </DropdownPopover>
        </Dropdown>
      </div>
    </aside>
  );
}
