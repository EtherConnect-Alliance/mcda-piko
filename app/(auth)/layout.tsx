import type { Metadata } from "next";
import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "账号",
};

const POINTS = [
  "连接开发者、技术组织与联盟项目",
  "为成员项目提供统一的展示与评优平台",
  "公开透明的联盟规则与审核流程",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background-full lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-accent-600 p-10 text-text-white lg:flex">
        <Link href="/" className="inline-flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-text-white">
          <LogoMark className="h-9" variant="white" />
          <span className="text-title-3-semibold text-text-white">MCDA</span>
        </Link>

        <div>
          <p className="text-caption-1-semibold uppercase tracking-wide text-accent-200">
            Minecraft China Developer Alliance
          </p>
          <h2 className="mt-3 max-w-md text-display-4-semibold leading-tight text-text-white">
            {SITE.tagline}
          </h2>
          <ul className="mt-6 space-y-2.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2 text-body-2-regular text-accent-100">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-200" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-caption-2-regular leading-relaxed text-accent-200">
          MCDA · 开发者联合联盟
        </p>
      </aside>

      <div className="flex flex-col">
        <div className="flex items-center justify-between px-6 py-5">
          <Link href="/" className="inline-flex items-center gap-2 lg:hidden">
            <LogoMark className="h-7" />
            <span className="text-title-3-semibold text-text-primary">MCDA</span>
          </Link>
          <Link
            href="/"
            className="ms-auto text-caption-1-medium text-text-tertiary hover:text-text-primary"
          >
            返回首页
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
