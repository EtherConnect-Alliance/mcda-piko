import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";

import { checkRateLimit } from "./rate-limit";

export const API_VERSION = 1;

export class ApiParamError extends Error {
  param: string;

  constructor(param: string, message: string) {
    super(message);
    this.param = param;
  }
}

const BASE_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "If-None-Match",
  "Access-Control-Max-Age": "86400",
};

export function clientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  return request.headers.get("x-real-ip") ?? "local";
}

export function weakEtag(parts: (string | null | undefined)[]) {
  const hash = createHash("sha1").update(parts.join(":")).digest("base64url");
  return `W/"${hash}"`;
}

export function apiOptions() {
  return new Response(null, { status: 204, headers: { ...BASE_CORS } });
}

export function apiJson(
  body: unknown,
  {
    status = 200,
    cacheSeconds = 60,
    etag,
    extraHeaders = {},
  }: {
    status?: number;
    cacheSeconds?: number | null;
    etag?: string;
    extraHeaders?: Record<string, string>;
  } = {},
) {
  const headers: Record<string, string> = {
    ...BASE_CORS,
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  };
  if (cacheSeconds !== null) {
    headers["Cache-Control"] =
      cacheSeconds > 0
        ? `public, max-age=0, s-maxage=${cacheSeconds}, stale-while-revalidate=300`
        : "no-store";
  }
  if (etag) headers.ETag = etag;
  return new Response(JSON.stringify(body), { status, headers });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  requestId: string,
  details?: { param: string; message: string }[],
) {
  return apiJson(
    { error: { code, message, requestId, ...(details ? { details } : {}) } },
    { status, cacheSeconds: null },
  );
}

export interface ApiContext {
  requestId: string;
}

export async function handleApi(
  request: NextRequest,
  handler: (context: ApiContext) => Promise<Response>,
): Promise<Response> {
  const requestId = crypto.randomUUID();
  const rate = checkRateLimit(clientIp(request));

  if (!rate.allowed) {
    const response = apiError(
      429,
      "rate_limited",
      "请求过于频繁，请稍后再试。",
      requestId,
    );
    response.headers.set("Retry-After", String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))));
    return decorate(response, requestId, rate);
  }

  let response: Response;
  try {
    response = await handler({ requestId });
  } catch (error) {
    if (error instanceof ApiParamError) {
      response = apiError(400, "bad_request", error.message, requestId, [
        { param: error.param, message: error.message },
      ]);
    } else {
      console.error(`[mcda:api] ${requestId}`, error);
      response = apiError(500, "internal_error", "服务暂时不可用，请稍后再试。", requestId);
    }
  }

  return decorate(response, requestId, rate);
}

function decorate(
  response: Response,
  requestId: string,
  rate: { limit: number; remaining: number; resetAt: number },
) {
  response.headers.set("X-Request-Id", requestId);
  response.headers.set("X-API-Version", String(API_VERSION));
  response.headers.set("X-RateLimit-Limit", String(rate.limit));
  response.headers.set("X-RateLimit-Remaining", String(rate.remaining));
  response.headers.set("X-RateLimit-Reset", String(Math.ceil(rate.resetAt / 1000)));
  response.headers.set("Access-Control-Allow-Origin", "*");
  return response;
}

/** Returns a 304 when the caller's If-None-Match matches the resource ETag. */
export function ifNoneMatch(request: NextRequest, etag: string) {
  const header = request.headers.get("if-none-match");
  return Boolean(header && header.split(",").map((item) => item.trim()).includes(etag));
}

export function notModified(etag: string) {
  return new Response(null, {
    status: 304,
    headers: {
      ...BASE_CORS,
      ETag: etag,
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
}

export { NextResponse };
