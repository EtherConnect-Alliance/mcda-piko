import { z } from "zod";

import { OPEN_SOURCE_LABELS, POST_CATEGORY_LABELS, SITE } from "@/lib/constants";

/** Response models for the public API. They are also the source of the
 *  OpenAPI components, so serializers and docs cannot drift silently. */

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string(),
    details: z.array(z.object({ param: z.string(), message: z.string() })).optional(),
  }),
});

export const apiMetaSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export const userOwnerSchema = z.object({
  kind: z.literal("user"),
  handle: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  url: z.string(),
});

export const ownerSchema = z.discriminatedUnion("kind", [
  userOwnerSchema,
  z.object({
    kind: z.literal("organization"),
    slug: z.string(),
    name: z.string(),
    iconUrl: z.string().nullable(),
    url: z.string(),
  }),
]);

export const projectSummarySchema = z.object({
  shortId: z.string(),
  name: z.string(),
  shortName: z.string(),
  type: z.object({ key: z.string(), label: z.string() }).nullable(),
  status: z.object({ key: z.string(), label: z.string(), tone: z.string() }).nullable(),
  reviewStatus: z.object({ key: z.string(), label: z.string() }),
  openSource: z.enum(["full", "partial", "closed"]),
  openSourceLabel: z.string(),
  license: z.string(),
  iconUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  summary: z.string(),
  owner: ownerSchema.nullable(),
  primaryOwner: userOwnerSchema.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  publishedAt: z.string().nullable(),
  url: z.string(),
});

export const projectDetailSchema = projectSummarySchema.extend({
  readme: z.string(),
  promoImages: z.array(z.string().url()),
  websiteUrl: z.string(),
  docsUrl: z.string(),
  copyrightText: z.string(),
  privacyUrl: z.string(),
  termsUrl: z.string(),
});

export const projectListSchema = z.object({
  data: z.array(projectSummarySchema),
  meta: apiMetaSchema,
});

export const organizationSummarySchema = z.object({
  slug: z.string(),
  name: z.string(),
  shortName: z.string().nullable(),
  iconUrl: z.string().nullable(),
  description: z.string().nullable(),
  websiteUrl: z.string().nullable(),
  memberCount: z.number().int(),
  createdAt: z.string(),
  url: z.string(),
});

export const organizationMemberSchema = z.object({
  handle: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  role: z.enum(["founder", "admin", "member"]),
});

export const organizationDetailSchema = organizationSummarySchema.extend({
  members: z.array(organizationMemberSchema),
  projects: z.array(projectSummarySchema),
});

export const organizationListSchema = z.object({
  data: z.array(organizationSummarySchema),
  meta: apiMetaSchema,
});

export const memberSummarySchema = z.object({
  handle: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable(),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
  role: z.enum(["developer", "admin"]),
  organizations: z.array(z.object({ slug: z.string(), name: z.string() })),
  createdAt: z.string(),
  url: z.string(),
});

export const memberDetailSchema = memberSummarySchema.extend({
  projects: z.array(projectSummarySchema),
});

export const memberListSchema = z.object({
  data: z.array(memberSummarySchema),
  meta: apiMetaSchema,
});

export const postSummarySchema = z.object({
  slug: z.string(),
  title: z.string(),
  category: z.string(),
  categoryLabel: z.string(),
  excerpt: z.string(),
  coverUrl: z.string().nullable(),
  pinned: z.boolean(),
  showOnDashboard: z.boolean(),
  publishedAt: z.string().nullable(),
  url: z.string(),
});

export const postDetailSchema = postSummarySchema.extend({
  content: z.string(),
  author: z.object({ displayName: z.string(), handle: z.string().nullable() }).nullable(),
});

export const postListSchema = z.object({
  data: z.array(postSummarySchema),
  meta: apiMetaSchema,
});

export const metaSchema = z.object({
  apiVersion: z.literal(1),
  stage: z.enum(["preparing", "live"]),
  site: z.object({ name: z.string(), shortName: z.string(), tagline: z.string() }),
  types: z.array(z.object({ key: z.string(), label: z.string(), description: z.string().nullable() })),
  statuses: z.array(
    z.object({ key: z.string(), label: z.string(), tone: z.string(), description: z.string().nullable() }),
  ),
  reviewStatuses: z.array(z.object({ key: z.string(), label: z.string() })),
  categories: z.array(z.object({ key: z.string(), label: z.string() })),
  openSourceOptions: z.array(z.object({ key: z.string(), label: z.string() })),
  sortOptions: z.array(z.object({ key: z.string(), label: z.string() })),
});

export const statsSchema = z.object({
  projects: z.number().int(),
  developers: z.number().int(),
  organizations: z.number().int(),
});

export const healthSchema = z.object({
  status: z.literal("ok"),
  time: z.string(),
  apiVersion: z.literal(1),
});

export const CATEGORY_OPTIONS = Object.entries(POST_CATEGORY_LABELS).map(([key, label]) => ({
  key,
  label,
}));

export const OPEN_SOURCE_OPTIONS = Object.entries(OPEN_SOURCE_LABELS).map(([key, label]) => ({
  key,
  label,
}));

export const SORT_OPTIONS = [
  { key: "rank", label: "推荐优先" },
  { key: "newest", label: "最新发布" },
  { key: "name", label: "按名称" },
] as const;

export const SITE_META = {
  name: SITE.nameZh,
  shortName: SITE.shortName,
  tagline: SITE.tagline,
};
