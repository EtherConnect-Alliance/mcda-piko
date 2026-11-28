import type { NextRequest } from "next/server";

import { buildOpenApiDocument } from "@/lib/api/openapi";
import { apiJson, apiOptions, handleApi } from "@/lib/api/respond";

export async function GET(request: NextRequest) {
  return handleApi(request, async () =>
    apiJson(buildOpenApiDocument(), { cacheSeconds: 3600 }),
  );
}

export function OPTIONS() {
  return apiOptions();
}
