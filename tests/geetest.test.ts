import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildGeetestSignToken,
  geetestPayloadFromForm,
  validateGeetest,
} from "@/lib/geetest.ts";

test("geetest sign token is a deterministic HMAC-SHA256 hex digest", () => {
  const token = buildGeetestSignToken("lot-123", "key-456");
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal(token, buildGeetestSignToken("lot-123", "key-456"));
  assert.notEqual(token, buildGeetestSignToken("lot-124", "key-456"));
});

test("geetest form payload reads the four client fields", () => {
  const form = new FormData();
  form.set("lot_number", "lot");
  form.set("captcha_output", "output");
  form.set("pass_token", "pass");
  form.set("gen_time", "123");
  assert.deepEqual(geetestPayloadFromForm(form), {
    lotNumber: "lot",
    captchaOutput: "output",
    passToken: "pass",
    genTime: "123",
  });
});

test("geetest skips when unconfigured and fails closed on partial config", async () => {
  const originalId = process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID;
  const originalKey = process.env.GEETEST_CAPTCHA_KEY;

  try {
    delete process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID;
    delete process.env.GEETEST_CAPTCHA_KEY;
    const skipped = await validateGeetest({
      lotNumber: "lot",
      captchaOutput: "output",
      passToken: "pass",
      genTime: "123",
    });
    assert.equal(skipped.ok, true);
    assert.equal(skipped.skipped, true);

    process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID = "captcha-id";
    delete process.env.GEETEST_CAPTCHA_KEY;
    const partial = await validateGeetest({
      lotNumber: "lot",
      captchaOutput: "output",
      passToken: "pass",
      genTime: "123",
    });
    assert.equal(partial.ok, false);
  } finally {
    if (originalId === undefined) delete process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID;
    else process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID = originalId;
    if (originalKey === undefined) delete process.env.GEETEST_CAPTCHA_KEY;
    else process.env.GEETEST_CAPTCHA_KEY = originalKey;
  }
});
