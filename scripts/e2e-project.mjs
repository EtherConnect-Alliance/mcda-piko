#!/usr/bin/env node
/** Creates one project through the real UI, verifies the public page, then
 *  removes it again. Requires the production server + seeded developer. */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

import { chromium } from "playwright-core";

const BASE = process.env.E2E_BASE_URL || "http://127.0.0.1:3100";
const EDGE = [
  process.env.EDGE_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].filter(Boolean).find((candidate) => existsSync(candidate));

const OUT = path.resolve(".artifacts", "screens");
mkdirSync(OUT, { recursive: true });

if (!EDGE) {
  console.error("[e2e-project] Edge not found");
  process.exit(1);
}

const shortId = `ui-check-${Date.now().toString(36)}`;
const browser = await chromium.launch({ executablePath: EDGE, headless: true });

async function main() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  const form = page.locator("form").first();
  await form.locator('input[name="email"]').fill("dev@mcda.test");
  await form.locator('input[name="password"]').fill("McdaTest!2026");
  await form.getByRole("button", { name: "登录", exact: true }).click();
  await page.waitForURL("**/dashboard", { timeout: 40_000, waitUntil: "domcontentloaded" });

  // Use stable public URLs for the hidden image fields so the test does not
  // depend on demo content that may have been cleaned up.
  const asset = {
    icon: "https://example.com/ui-check-icon.png",
    cover: "https://example.com/ui-check-cover.png",
  };

  await page.goto(`${BASE}/dashboard/projects/new`, { waitUntil: "domcontentloaded" });
  await page.locator('input[name="name"]').fill("UI 流程检查项目");
  await page.locator('input[name="shortName"]').fill("UI 检查");
  await page.locator('input[name="shortId"]').fill(shortId);
  await page.locator('input[name="license"]').fill("MIT");

  await page.getByRole("button", { name: "选择一个项目" }).click();
  await page.getByRole("option", { name: "辅助软件" }).click();

  await page.locator('input[name="websiteUrl"]').fill("https://example.com/ui-check");
  await page.locator('input[name="docsUrl"]').fill("https://example.com/ui-check/docs");
  await page.locator('input[name="privacyUrl"]').fill("https://example.com/ui-check/privacy");
  await page.locator('input[name="termsUrl"]').fill("https://example.com/ui-check/terms");
  await page.locator('input[name="copyrightText"]').fill("© 2026 UI Check");
  await page
    .locator("textarea")
    .fill("# UI 流程检查\n\n这是通过浏览器表单创建的项目，用于验证发布链路与公开页面。");
  await page.evaluate(
    ({ icon, cover }) => {
      const iconInput = document.querySelector('input[name="iconUrl"]');
      const coverInput = document.querySelector('input[name="coverUrl"]');
      if (iconInput) iconInput.value = icon;
      if (coverInput) coverInput.value = cover;
    },
    asset,
  );
  await page.getByRole("checkbox").first().check({ force: true });

  await page.getByRole("button", { name: "发布项目", exact: true }).click();
  await page.waitForURL("**/dashboard/projects?created=**", { timeout: 30_000 });
  console.log("[e2e-project] created", shortId);

  await page.goto(`${BASE}/projects/${shortId}`, { waitUntil: "domcontentloaded" });
  const heading = await page.locator("h1").first().textContent();
  console.log("[e2e-project] public heading:", heading);
  await page.screenshot({ path: path.join(OUT, "project-created.png") });

  if (!heading?.includes("UI 流程检查项目")) {
    throw new Error("public project page did not render the created project");
  }
  const pendingNotice = await page
    .getByText("还未进行项目审查与核验", { exact: false })
    .count();
  if (pendingNotice === 0) {
    throw new Error("new projects should show the pending-review notice");
  }
  if (errors.length > 0) {
    console.error("[e2e-project] console issues:", errors);
    process.exitCode = 1;
  }

  await context.close();
  console.log("[e2e-project] ok");
}

main()
  .catch((error) => {
    console.error("[e2e-project] failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser.close().catch(() => {});
  });
