import type { NextRequest } from "next/server";

import { apiJson, apiOptions, handleApi } from "@/lib/api/respond";

export async function GET(request: NextRequest) {
  return handleApi(request, async () =>
    apiJson(
      { status: "ok", time: new Date().toISOString(), apiVersion: 1 },
      { cacheSeconds: null },
    ),
  );
}

export function OPTIONS() {
  return apiOptions();
}
