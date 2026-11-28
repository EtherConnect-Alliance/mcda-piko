import type { NextRequest } from "next/server";

import { apiPosts, projectPageMeta } from "@/lib/api/data";
import { parseListQuery } from "@/lib/api/params";
import { apiError, apiJson, apiOptions, handleApi } from "@/lib/api/respond";

export async function GET(request: NextRequest) {
  return handleApi(request, async ({ requestId }) => {
    const parsed = parseListQuery(new URL(request.url));
    if (!parsed.ok) {
      return apiError(400, "bad_request", "查询参数不合法", requestId, parsed.details);
    }

    const { items, total } = await apiPosts({
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      category: parsed.data.category,
    });
    return apiJson({
      data: items,
      meta: projectPageMeta(total, parsed.data.page, parsed.data.pageSize),
    });
  });
}

export function OPTIONS() {
  return apiOptions();
}
