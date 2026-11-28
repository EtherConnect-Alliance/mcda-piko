import Link from "next/link";
import { RiMailLine } from "@remixicon/react";

import { ButtonLink } from "@/components/base/buttons/button";
import { LogoMark } from "@/components/brand/logo";
import { SITE } from "@/lib/constants";
import type { SiteSettings } from "@/lib/types";

const footerGroups = [
  {
    title: "关于",
    links: [
      { href: "/about", label: "关于 MCDA" },
      { href: "/join", label: "加入联盟" },
      { href: "/awards", label: "年度评优" },
      { href: "/blog", label: "联盟动态" },
    ],
  },
  {
    title: "联盟",
    links: [
      { href: "/projects", label: "项目目录" },
      { href: "/organizations", label: "组织目录" },
      { href: "/members", label: "开发者目录" },
    ],
  },
  {
    title: "参与",
    links: [
      { href: "/register", label: "注册账号" },
      { href: "/dashboard", label: "控制台" },
      { href: "/dashboard/projects/new", label: "发布项目" },
    ],
  },
  {
    title: "法务",
    links: [
      { href: "/legal/terms", label: "用户协议" },
      { href: "/legal/privacy", label: "隐私政策" },
      { href: "/legal/disclaimer", label: "免责声明" },
    ],
  },
] as const;

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="border-t border-separator-border bg-background-full">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="site-footer-grid grid gap-x-6 gap-y-10">
          <div className="site-footer-brand flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <LogoMark />
              <div>
                <p className="text-title-3-semibold text-text-primary">MCDA</p>
                <p className="text-caption-1-regular text-text-tertiary">{SITE.nameZh}</p>
              </div>
            </div>
            <p className="max-w-sm text-body-2-regular leading-relaxed text-text-secondary">
              由开发者与组织联合发起的《Minecraft》联盟。连接开发者，展示作品，让好项目被看见。
            </p>
            <a
              href={`mailto:${settings.contact_email}`}
              className="inline-flex w-fit items-center gap-2 rounded-md text-body-2-regular text-text-secondary outline-none transition-colors hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <RiMailLine aria-hidden="true" className="size-4 text-foreground-icon-secondary" />
              <span>{settings.contact_email}</span>
            </a>
            <div>
              <ButtonLink href="/join" variant="secondary" size="small">
                加入联盟
              </ButtonLink>
            </div>
          </div>

          <nav aria-label="页脚导航" className="site-footer-nav grid gap-x-6 gap-y-10">
            {footerGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-3">
                <h2 className="text-body-medium text-text-secondary">{group.title}</h2>
                <ul className="flex flex-col gap-2.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="rounded-sm text-body-2-regular text-text-secondary transition-colors hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-separator-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-caption-2-regular text-text-tertiary">
            <Link
              href="/legal/disclaimer"
              className="rounded-sm transition-colors hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              {SITE.disclaimer}
            </Link>
          </p>
          <p className="shrink-0 text-caption-2-regular text-text-tertiary">
            © {new Date().getFullYear()} MCDA
          </p>
        </div>
      </div>
    </footer>
  );
}
