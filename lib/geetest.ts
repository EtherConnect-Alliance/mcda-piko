import { createHmac } from "node:crypto";

/**
 * GeeTest CAPTCHA v4 server-side verification.
 *
 * The client only receives the public `captcha_id`; `captcha_key` never leaves
 * the server. Any network/configuration failure is treated as a failed check
 * for the high-risk auth actions that use this helper.
 */

export interface GeetestConfig {
  captchaId: string;
  captchaKey: string;
  enabled: boolean;
}

export interface GeetestPayload {
  lotNumber: string;
  captchaOutput: string;
  passToken: string;
  genTime: string;
}

export interface GeetestResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
}

export function getGeetestConfig(): GeetestConfig {
  const captchaId = process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID?.trim() ?? "";
  const captchaKey = process.env.GEETEST_CAPTCHA_KEY?.trim() ?? "";
  return { captchaId, captchaKey, enabled: Boolean(captchaId) };
}

export function buildGeetestSignToken(lotNumber: string, captchaKey: string) {
  return createHmac("sha256", captchaKey).update(lotNumber).digest("hex");
}

export function geetestPayloadFromForm(formData: FormData): GeetestPayload {
  return {
    lotNumber: String(formData.get("lot_number") ?? "").trim(),
    captchaOutput: String(formData.get("captcha_output") ?? "").trim(),
    passToken: String(formData.get("pass_token") ?? "").trim(),
    genTime: String(formData.get("gen_time") ?? "").trim(),
  };
}

export async function validateGeetest(payload: GeetestPayload): Promise<GeetestResult> {
  const { captchaId, captchaKey } = getGeetestConfig();

  // Local development and tests can run without GeeTest credentials.
  if (!captchaId && !captchaKey) return { ok: true, skipped: true };

  if (!captchaId || !captchaKey) {
    console.error("[mcda] geetest configuration is incomplete");
    return { ok: false, reason: "geetest configuration is incomplete" };
  }

  if (
    !payload.lotNumber ||
    !payload.captchaOutput ||
    !payload.passToken ||
    !payload.genTime
  ) {
    return { ok: false, reason: "missing captcha params" };
  }

  try {
    const body = new URLSearchParams({
      lot_number: payload.lotNumber,
      captcha_output: payload.captchaOutput,
      pass_token: payload.passToken,
      gen_time: payload.genTime,
      sign_token: buildGeetestSignToken(payload.lotNumber, captchaKey),
    });

    const response = await fetch(
      `https://gcaptcha4.geetest.com/validate?captcha_id=${encodeURIComponent(captchaId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      },
    );

    if (!response.ok) {
      console.warn(`[mcda] geetest validate http ${response.status}`);
      return { ok: false, reason: `geetest http ${response.status}` };
    }

    const data = (await response.json().catch(() => null)) as
      | { status?: string; result?: string; reason?: string; msg?: string; code?: string }
      | null;

    if (!data) return { ok: false, reason: "invalid geetest response" };
    if (data.result === "success") return { ok: true };

    console.warn(
      "[mcda] geetest rejected:",
      data.code ?? data.status ?? "unknown",
      data.reason ?? data.msg ?? "",
    );
    return { ok: false, reason: data.reason ?? data.msg ?? "captcha failed" };
  } catch (error) {
    console.warn(
      "[mcda] geetest validate error:",
      error instanceof Error ? error.message : error,
    );
    return { ok: false, reason: "captcha service unavailable" };
  }
}
