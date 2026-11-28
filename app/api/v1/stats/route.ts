import type { NextRequest } from "next/server";

import { apiStats } from "@/lib/api/data";
import { apiJson, apiOptions, handleApi } from "@/lib/api/respond";

export async function GET(request: NextRequest) {
  return handleApi(request, async () => apiJson(await apiStats(), { cacheSeconds: 300 }));
}

export function OPTIONS() {
  return apiOptions();
}
