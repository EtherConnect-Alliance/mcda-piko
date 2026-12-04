#!/usr/bin/env node
/**
 * Visual + smoke E2E against a running production server.
 *
 *   node scripts/e2e-ui.mjs
 *
 * Requires Microsoft Edge (default path below) and seeded test accounts from
 * `scripts/seed-test-users.mjs`. Screenshots land in `.artifacts/screens/`.
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

import { chromium } from "playwright-core";

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:3100";
const OUT = path.resolve(".artifacts", "screens");
const EDGE_CANDIDATES = [
  process.env.EDGE_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean);

const edge = EDGE_CANDIDATES.find((candidate) => existsSync(candidate));
if (!edge) {
  console.error("[e2e-ui] Microsoft Edge not found. Set EDGE_PATH.");
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: edge, headless: true });
const issues = [];
let failures = 0;

async function makePage(viewport) {
  const context = await browser.newContext({
    viewport,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") {
      issues.push(`console: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => issues.push(`pageerror: ${error.message}`));
  return { context, page };
}

async function shot(page, name, { fullPage = false } = {}) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage });
  console.log(`[e2e-ui] screenshot ${name}.png`);
}

async function goto(page, route) {
  const response = await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  try {
    await page.waitForLoadState("load", { timeout: 15_000 });
  } catch {
    // Remote demo images may still be in flight; the screenshot is still useful.
  }
  if (!response || response.status() >= 400) {
    failures += 1;
    console.error(`[e2e-ui] ${route} -> ${response?.status()}`);
  }
  return response;
}

async function login(page, email, password) {
  await goto(page, "/login");
  const form = page.locator("form").first();
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(password);
  await form.getByRole("button", { name: "登录", exact: true }).click();
  await page.waitForURL("**/dashboard", { timeout: 40_000, waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
}

async function setDark(page) {
  await page.evaluate(() => {
    localStorage.setItem("boardui:theme", "dark");
    document.documentElement.classList.add("dark");
  });
}

async function main() {
  // Public pages
  {
    const { context, page } = await makePage({ width: 1440, height: 900 });
    await goto(page, "/", "networkidle");
    await shot(page, "home-desktop");
    await goto(page, "/projects", "networkidle");
    await shot(page, "projects-desktop");
    await goto(page, "/projects/server-kit", "networkidle");
    await shot(page, "project-detail", { fullPage: true });
    await goto(page, "/organizations", "networkidle");
    await shot(page, "organizations-desktop");
    await goto(page, "/organizations/block-workshop", "networkidle");
    await shot(page, "organization-detail", { fullPage: true });
    await goto(page, "/members", "networkidle");
    await shot(page, "members-desktop");
    await goto(page, "/blog", "networkidle");
    await shot(page, "blog-desktop");
    await goto(page, "/blog/mcda-roadmap", "networkidle");
    await shot(page, "blog-detail", { fullPage: true });
    await goto(page, "/blog", "networkidle");
    await shot(page, "api-docs-desktop");
    await goto(page, "/login", "networkidle");
    await shot(page, "login-desktop");
    await context.close();
  }

  // Mobile home + dark mode
  {
    const { context, page } = await makePage({ width: 390, height: 844 });
    await goto(page, "/", "networkidle");
    await shot(page, "home-mobile");
    await setDark(page);
    await page.reload({ waitUntil: "networkidle" });
    await shot(page, "home-dark-mobile");
    await context.close();
  }

  // Developer dashboard + editors
  {
    const { context, page } = await makePage({ width: 1440, height: 900 });
    await login(page, "dev@mcda.test", "McdaTest!2026");
    await shot(page, "dashboard-dev");
    await goto(page, "/dashboard/projects/new", "networkidle");
    await shot(page, "project-new", { fullPage: true });
    await goto(page, "/dashboard/organizations/new", "networkidle");
    await shot(page, "organization-new", { fullPage: true });
    await goto(page, "/dashboard/profile", "networkidle");
    await shot(page, "profile");
    await context.close();
  }

  // Admin
  {
    const { context, page } = await makePage({ width: 1440, height: 900 });
    await login(page, "admin@mcda.test", "McdaTest!2026");
    await goto(page, "/dashboard/admin", "networkidle");
    await shot(page, "admin-home");
    await goto(page, "/dashboard/admin/users", "networkidle");
    await shot(page, "admin-users");
    await goto(page, "/dashboard/admin/organizations", "networkidle");
    await shot(page, "admin-organizations");
    await goto(page, "/dashboard/admin/projects", "networkidle");
    await shot(page, "admin-projects");
    await goto(page, "/dashboard/admin/awards", "networkidle");
    await shot(page, "admin-awards");
    await goto(page, "/dashboard/admin/awards/new", "networkidle");
    await shot(page, "admin-award-new", { fullPage: true });
    await goto(page, "/dashboard/admin/settings?tab=taxonomy", "networkidle");
    await shot(page, "admin-taxonomy", { fullPage: true });
    await goto(page, "/dashboard/admin/settings", "networkidle");
    await shot(page, "admin-settings");
    await goto(page, "/dashboard/admin/posts/new", "networkidle");
    await shot(page, "admin-post-new", { fullPage: true });
    await context.close();
  }

  await browser.close();

  if (issues.length > 0) {
    console.error(`[e2e-ui] ${issues.length} browser issue(s):`);
    for (const issue of issues) console.error(` - ${issue}`);
    failures += issues.length;
  }

  console.log(`[e2e-ui] done, ${failures} failure(s), screenshots in ${OUT}`);
  if (failures > 0) process.exit(1);
}

main().catch(async (error) => {
  console.error("[e2e-ui] fatal:", error);
  await browser.close().catch(() => {});
  process.exit(1);
});
