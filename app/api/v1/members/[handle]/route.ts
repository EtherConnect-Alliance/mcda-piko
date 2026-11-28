import type { NextRequest } from "next/server";

import { apiMember } from "@/lib/api/data";
import {
  apiError,
  apiJson,
  apiOptions,
  handleApi,
  ifNoneMatch,
  notModified,
  weakEtag,
} from "@/lib/api/respond";

type Params = { handle: string };

export async function GET(request: NextRequest, { params }: { params: Promise<Params> }) {
  const { handle } = await params;

  return handleApi(request, async ({ requestId }) => {
    const member = await apiMember(handle);
    if (!member) {
      return apiError(404, "not_found", "开发者不存在或未认证。", requestId);
    }

    const etag = weakEtag([member.handle, member.createdAt]);
    if (ifNoneMatch(request, etag)) return notModified(etag);

    return apiJson({ data: member }, { etag });
  });
}

export function OPTIONS() {
  return apiOptions();
}
