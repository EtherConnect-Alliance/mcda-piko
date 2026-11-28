"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiMenuLine } from "@remixicon/react";

import { Button } from "@/components/base/buttons/button";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";
import {
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerTrigger,
} from "@/components/base/drawer/drawer";
import { NAV_ITEMS } from "@/lib/constants";
import { cx } from "@/utils/cx";

export function MobileNav({ dashboardHref }: { dashboardHref?: string }) {
  const pathname = usePathname();

  return (
    <DrawerTrigger>
      <Button iconOnly variant="ghost" leadingIcon={RiMenuLine} aria-label="打开导航" />
      <Drawer placement="end" size="sm" aria-label="站点导航">
        {({ close }) => (
          <>
            <DrawerHeader title="MCDA" description="Minecraft中国开发者联盟" />
            <DrawerBody>
              <nav className="flex flex-col gap-1" aria-label="站点导航">
                <Link
                  href="/"
                  onClick={close}
                  className={cx(
                    "rounded-lg px-3 py-2.5 text-body-medium",
                    pathname === "/"
                      ? "bg-background-secondary-default text-text-primary"
                      : "text-text-secondary hover:bg-background-secondary-default hover:text-text-primary",
                  )}
                >
                  首页
                </Link>
                {NAV_ITEMS.map((item) => {
                  const active =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={close}
                      className={cx(
                        "rounded-lg px-3 py-2.5 text-body-medium",
                        active
                          ? "bg-background-secondary-default text-text-primary"
                          : "text-text-secondary hover:bg-background-secondary-default hover:text-text-primary",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <div className="my-2 h-px bg-separator-border" />
                <Link
                  href="/join"
                  onClick={close}
                  className="rounded-lg px-3 py-2.5 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary"
                >
                  加入联盟
                </Link>
                <Link
                  href={dashboardHref ?? "/dashboard"}
                  onClick={close}
                  className="rounded-lg px-3 py-2.5 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary"
                >
                  {dashboardHref ? "控制台" : "进入控制台"}
                </Link>
                <div className="mt-2 border-t border-separator-border pt-3">
                  <ThemeToggle appearance="segmented" size="small" />
                </div>
              </nav>
            </DrawerBody>
          </>
        )}
      </Drawer>
    </DrawerTrigger>
  );
}
