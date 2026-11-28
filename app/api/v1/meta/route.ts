import type { NextRequest } from "next/server";

import { apiMeta } from "@/lib/api/data";
import { apiJson, apiOptions, handleApi } from "@/lib/api/respond";

export async function GET(request: NextRequest) {
  return handleApi(request, async () => apiJson(await apiMeta()));
}

export function OPTIONS() {
  return apiOptions();
}
