import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";

import { DirectionProvider } from "@/components/foundations/direction/direction";
import { Toaster } from "@/components/base/toast/toast";
import { NavigationProgress } from "@/components/ui/navigation-progress";
import { SITE } from "@/lib/constants";
import { getSiteUrl } from "@/lib/env";

import "@/styles/globals.css";

// BoardUI's theme reads its typeface from --font-inter (styles/theme.css).
// CJK falls back to the platform's system font per glyph, which keeps the
// bundle small while Chinese copy still renders in a native face.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

const themeScript = `try{var t=localStorage.getItem('boardui:theme');if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SITE.shortName} · ${SITE.nameZh}`,
    template: `%s · ${SITE.shortName}`,
  },
  description: SITE.subline,
  applicationName: SITE.shortName,
  keywords: [
    "MCDA",
    "Minecraft中国开发者联盟",
    "Minecraft 第三方启动器",
    "MC 服务端",
    "开发者联盟",
    "开发者联盟",
  ],
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: `${SITE.shortName} · ${SITE.nameZh}`,
    title: `${SITE.shortName} · ${SITE.nameZh}`,
    description: SITE.subline,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.shortName} · ${SITE.nameZh}`,
    description: SITE.subline,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="zh-CN"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <Script id="boardui-theme-initialization" strategy="beforeInteractive">
          {themeScript}
        </Script>
      </head>
      <body className="min-h-full bg-background-full text-text-primary">
        <DirectionProvider locale="zh-CN">
          <NavigationProgress />
          <Toaster aria-label="操作提示" closeLabel="关闭提示" />
          <a
            href="#main"
            className="sr-only rounded-md bg-background-primary-default px-3 py-2 text-body-medium text-text-primary shadow-card focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-200"
          >
            跳到正文
          </a>
          {children}
        </DirectionProvider>
      </body>
    </html>
  );
}
