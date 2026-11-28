import type { NextRequest } from "next/server";

import { apiOrganization } from "@/lib/api/data";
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
    const organization = await apiOrganization(slug);
    if (!organization) {
      return apiError(404, "not_found", "组织不存在或尚未公开。", requestId);
    }

    const etag = weakEtag([organization.slug, organization.createdAt, String(organization.memberCount)]);
    if (ifNoneMatch(request, etag)) return notModified(etag);

    return apiJson({ data: organization }, { etag });
  });
}

export function OPTIONS() {
  return apiOptions();
}
