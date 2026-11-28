import type { NextRequest } from "next/server";

import { apiProject } from "@/lib/api/data";
import {
  apiError,
  apiJson,
  apiOptions,
  handleApi,
  ifNoneMatch,
  notModified,
  weakEtag,
} from "@/lib/api/respond";

type Params = { shortId: string };

export async function GET(request: NextRequest, { params }: { params: Promise<Params> }) {
  const { shortId } = await params;

  return handleApi(request, async ({ requestId }) => {
    const project = await apiProject(shortId);
    if (!project) {
      return apiError(404, "not_found", "项目不存在或未公开。", requestId);
    }

    const etag = weakEtag([project.shortId, project.updatedAt]);
    if (ifNoneMatch(request, etag)) return notModified(etag);

    return apiJson({ data: project }, { etag });
  });
}

export function OPTIONS() {
  return apiOptions();
}
