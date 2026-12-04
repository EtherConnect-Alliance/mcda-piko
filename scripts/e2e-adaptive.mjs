#!/usr/bin/env node
/**
 * Responsive/overflow audit + dashboard screenshots.
 *
 *   node scripts/e2e-adaptive.mjs
 *
 * Requires the production server, Microsoft Edge, and the seeded admin
 * (`scripts/seed-test-users.mjs`). Exits non-zero when a page scrolls
 * horizontally or logs a browser error.
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

import { chromium } from "playwright-core";

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:3100";
const EDGE = [
  process.env.EDGE_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean).find((candidate) => existsSync(candidate));

const OUT = path.resolve(".artifacts", "adaptive");
mkdirSync(OUT, { recursive: true });

if (!EDGE) {
  console.error("[adaptive] Edge not found");
  process.exit(1);
}

const PUBLIC_ROUTES = [
  "/",
  "/projects",
  "/projects/server-kit",
  "/organizations",
  "/organizations/block-workshop",
  "/members",
  "/blog",
  "/blog/mcda-roadmap",
  "/about",
  "/awards",
  "/join",
  "/legal/privacy",
];

const DASHBOARD_ROUTES = [
  "/dashboard",
  "/dashboard/projects",
  "/dashboard/projects/new",
  "/dashboard/organizations",
  "/dashboard/invitations",
  "/dashboard/verification",
  "/dashboard/profile",
  "/dashboard/admin",
  "/dashboard/admin/users",
  "/dashboard/admin/users?tab=applications",
  "/dashboard/admin/projects",
  "/dashboard/admin/projects?tab=claims",
  "/dashboard/admin/organizations",
  "/dashboard/admin/organizations?tab=claims",
  "/dashboard/admin/awards",
  "/dashboard/admin/posts",
  "/dashboard/admin/settings",
  "/dashboard/admin/settings?tab=taxonomy",
];

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const issues = [];

async function newContext(width, height = 900) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error" && !/_next\/hmr|WebSocket connection/.test(message.text())) issues.push(`console ${page.url()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => issues.push(`pageerror ${page.url()}: ${error.message}`));
  return { context, page };
}

async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  const form = page.locator("form").first();
  await form.locator('input[name="email"]').fill("admin@mcda.test");
  await form.locator('input[name="password"]').fill("McdaTest!2026");
  await form.getByRole("button", { name: "登录", exact: true }).click();
  await page.waitForURL("**/dashboard", { timeout: 60_000 });
  await page.waitForTimeout(500);
}

async function measure(page, route, width) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(450);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" }).catch(() => {});
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const offenders = [...document.querySelectorAll("main *")]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === "string" ? element.className : "",
          right: Math.round(rect.right),
          width: Math.round(rect.width),
        };
      })
      .filter(
        (item) =>
          item.width > 0 &&
          item.right > window.innerWidth + 1 &&
          !item.className.includes("sr-only"),
      )
      .slice(0, 4);
    return {
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      offenders,
    };
  });

  const overflow = result.scrollWidth > result.clientWidth + 1;
  if (overflow) {
    issues.push(
      `overflow ${width}px ${route}: scrollWidth=${result.scrollWidth} clientWidth=${result.clientWidth} offenders=${JSON.stringify(result.offenders)}`,
    );
  }
  return overflow;
}

async function main() {
  // Public routes at mobile, tablet and desktop.
  for (const width of [390, 768, 1440]) {
    const { context, page } = await newContext(width);
    for (const route of PUBLIC_ROUTES) {
      await measure(page, route, width);
    }
    await context.close();
  }

  // Dashboard routes as admin.
  for (const width of [390, 1024, 1440]) {
    const { context, page } = await newContext(width);
    await login(page);
    for (const route of DASHBOARD_ROUTES) {
      await measure(page, route, width);
    }

    if (width === 390) {
      await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, "dashboard-mobile.png"), fullPage: true });
      await page.getByRole("button", { name: "打开控制台导航" }).click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, "dashboard-mobile-drawer.png") });
    }

    if (width === 1024 || width === 1440) {
      await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, `dashboard-${width}.png`) });
    }

    if (width === 1440) {
      await page.waitForTimeout(2000);
      const collapse = page.getByRole("button", { name: "收起侧边栏" });
      if ((await collapse.count()) > 0) {
        await collapse.click().catch(() => {});
        await page.waitForTimeout(800);
      }
      await page.screenshot({ path: path.join(OUT, "dashboard-collapsed.png") });
      const expand = page.getByRole("button", { name: "展开侧边栏" });
      if ((await expand.count()) > 0) {
        await expand.click().catch(() => {});
        await page.waitForTimeout(400);
      }

      await page.goto(`${BASE}/dashboard/admin`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, "admin-1440.png") });
    }

    await context.close();
  }

  await browser.close();

  if (issues.length > 0) {
    console.error(`[adaptive] ${issues.length} issue(s):`);
    for (const issue of issues) console.error(` - ${issue}`);
    process.exitCode = 1;
  } else {
    console.log("[adaptive] no horizontal overflow or console errors");
  }
  console.log(`[adaptive] screenshots in ${OUT}`);
}

main().catch(async (error) => {
  console.error("[adaptive] fatal:", error);
  await browser.close().catch(() => {});
  process.exit(1);
});
