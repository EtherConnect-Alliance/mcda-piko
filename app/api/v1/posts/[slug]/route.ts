import type { NextRequest } from "next/server";

import { apiPost } from "@/lib/api/data";
import {
  apiError,
  apiJson,
  apiOptions,
  handleApi,
  ifNoneMatch,
  notModified,
  weakEtag,
} from "@/lib/api/respond";

type Params = { slug: string };

export async function GET(request: NextRequest, { params }: { params: Promise<Params> }) {
  const { slug } = await params;

  return handleApi(request, async ({ requestId }) => {
    const post = await apiPost(slug);
    if (!post) {
      return apiError(404, "not_found", "公告不存在或尚未发布。", requestId);
    }

    const etag = weakEtag([post.slug, post.publishedAt ?? ""]);
    if (ifNoneMatch(request, etag)) return notModified(etag);

    return apiJson({ data: post }, { etag });
  });
}

export function OPTIONS() {
  return apiOptions();
}
