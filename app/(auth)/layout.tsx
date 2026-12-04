import Link from "next/link";

import { LetterGlitch } from "@/components/auth/letter-glitch";
import GradientASCII from "@/components/auth/gascll";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background-full">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <GradientASCII
          colors={['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8']}
          shape="horizon"
          characters=" .·•●"
          cellSize={18}
          density={0.8}
        />
      </div>

      <header className="relative z-10 flex justify-end px-6 py-5 sm:px-10">
        <Link
          href="/"
          className="rounded-md text-caption-1-medium text-text-tertiary outline-none transition-colors hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          返回首页
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-8 pt-3 sm:px-6 sm:pb-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
