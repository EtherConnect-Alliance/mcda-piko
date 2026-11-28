"use client";

import Link from "next/link";
import { RiErrorWarningLine } from "@remixicon/react";
import { Textarea } from "@/components/base/textarea/textarea";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-background-full text-text-primary">
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-status-rose-background text-status-rose-text">
            <RiErrorWarningLine className="size-6" aria-hidden />
          </span>
          <h1 className="mt-6 text-title-1-semibold">Boom! 网页炸了 w(ﾟДﾟ)w</h1>
          <p className="mt-3 text-body-regular leading-relaxed text-text-secondary">
            可能是网络波动或服务暂时不可用。你可以重试，或先返回首页。
          </p>
          <Textarea
            className="mt-6 w-full text-start"
            label="错误信息"
            isReadOnly
            rows={8}
            resize="none"
            value={error.message || "未提供详细错误信息。"}
          />
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-9 items-center rounded-2lg bg-button-primary px-4 text-body-medium text-text-white"
            >
              刷新重试
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-2lg border border-border-button-default bg-background-primary-default px-4 text-body-medium text-text-primary"
            >
              返回首页
            </Link>
          </div>
          {error.digest ? (
            <p className="mt-6 text-caption-2-regular text-text-tertiary">Report ID · {error.digest}</p>
          ) : null}
           <p className="mt-6 text-caption-2-regular text-text-tertiary">© {new Date().getFullYear()} MCDA · Minecraft（中国）开发者联盟</p>
        </main>
      </body>
    </html>
  );
}
