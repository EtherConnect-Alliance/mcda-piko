import Link from "next/link";

import { ButtonLink } from "@/components/base/buttons/button";
import { LogoMark } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background-full px-6 py-16 text-center">
      <LogoMark className="h-12" />
      <p className="mt-6 text-caption-1-semibold uppercase tracking-wide text-text-tertiary">404</p>
      <h1 className="mt-2 text-title-1-semibold text-text-primary">页面不存在</h1>
      <p className="mt-3 max-w-md text-body-regular leading-relaxed text-text-secondary">
        链接可能已失效，或者内容已被隐藏、下架或屏蔽。
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <ButtonLink href="/">返回首页</ButtonLink>
        <ButtonLink href="/projects" variant="secondary">
          浏览项目
        </ButtonLink>
      </div>
      <Link href="/blog" className="mt-6 text-caption-1-regular text-text-tertiary hover:text-text-primary">
        查看联盟公告
      </Link>
    </main>
  );
}
