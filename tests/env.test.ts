import assert from "node:assert/strict";
import { test } from "node:test";

import { getSiteUrl } from "@/lib/env.ts";

test("getSiteUrl uses the deployment URL when no canonical URL is configured", () => {
  const keys = ["NEXT_PUBLIC_SITE_URL", "VERCEL_ENV", "VERCEL_URL"] as const;
  const previous = keys.map((key) => process.env[key]);

  try {
    keys.forEach((key) => delete process.env[key]);
    assert.equal(getSiteUrl(), "http://localhost:3000");

    process.env.VERCEL_URL = "mcda-preview.vercel.app";
    assert.equal(getSiteUrl(), "https://mcda-preview.vercel.app");

    process.env.VERCEL_ENV = "production";
    assert.equal(getSiteUrl(), "https://www.mcda.cn");

    process.env.NEXT_PUBLIC_SITE_URL = " https://custom.example/ ";
    assert.equal(getSiteUrl(), "https://custom.example");
  } finally {
    keys.forEach((key, index) => {
      const value = previous[index];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  }
});
