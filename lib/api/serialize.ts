import type { z } from "zod";

import { OPEN_SOURCE_LABELS, POST_CATEGORY_LABELS, REVIEW_STATUS_LABELS } from "@/lib/constants";
import { absoluteUrl } from "@/lib/format";
import { excerpt } from "@/lib/text";
import type {
  OrganizationRow,
  PostJoined,
  ProfileRow,
  ProjectJoined,
} from "@/lib/types";

import type {
  memberSummarySchema,
  organizationSummarySchema,
  postSummarySchema,
  projectDetailSchema,
  projectSummarySchema,
} from "./schemas";

export type ApiProjectSummary = z.infer<typeof projectSummarySchema>;
export type ApiProjectDetail = z.infer<typeof projectDetailSchema>;
export type ApiOrganizationSummary = z.infer<typeof organizationSummarySchema>;
export type ApiMemberSummary = z.infer<typeof memberSummarySchema>;
export type ApiPostSummary = z.infer<typeof postSummarySchema>;

function ownerOf(project: ProjectJoined): ApiProjectSummary["owner"] {
  if (project.owner_org) {
    return {
      kind: "organization",
      slug: project.owner_org.slug,
      name: project.owner_org.name,
      iconUrl: project.owner_org.icon_url,
      url: absoluteUrl(`/organizations/${project.owner_org.slug}`),
    };
  }
  if (project.owner_user) {
    return {
      kind: "user",
      handle: project.owner_user.handle,
      displayName: project.owner_user.display_name,
      avatarUrl: project.owner_user.avatar_url,
      url: absoluteUrl(`/members/${project.owner_user.handle}`),
    };
  }
  return null;
}

function primaryOwnerOf(project: ProjectJoined): ApiProjectSummary["primaryOwner"] {
  const profile = project.primary_owner;
  if (!profile) return null;
  return {
    kind: "user",
    handle: profile.handle,
    displayName: profile.display_name,
    avatarUrl: profile.avatar_url,
    url: absoluteUrl(`/members/${profile.handle}`),
  };
}

export function serializeProjectSummary(project: ProjectJoined): ApiProjectSummary {
  return {
    shortId: project.short_id,
    name: project.name,
    shortName: project.short_name,
    type: project.type ? { key: project.type.key, label: project.type.label } : null,
    status: project.status
      ? { key: project.status.key, label: project.status.label, tone: project.status.tone }
      : null,
    reviewStatus: {
      key: project.review_status,
      label:
        REVIEW_STATUS_LABELS[project.review_status] ?? project.review_status,
    },
    openSource: project.open_source,
    openSourceLabel: OPEN_SOURCE_LABELS[project.open_source],
    license: project.license,
    iconUrl: project.icon_url,
    coverUrl: project.cover_url,
    summary: excerpt(project.readme, 200),
    owner: ownerOf(project),
    primaryOwner: primaryOwnerOf(project),
    createdAt: project.created_at,
    updatedAt: project.updated_at,
    publishedAt: project.published_at,
    url: absoluteUrl(`/projects/${project.short_id}`),
  };
}

export function serializeProjectDetail(project: ProjectJoined): ApiProjectDetail {
  return {
    ...serializeProjectSummary(project),
    readme: project.readme,
    promoImages: project.promo_images,
    websiteUrl: project.website_url,
    docsUrl: project.docs_url,
    copyrightText: project.copyright_text,
    privacyUrl: project.privacy_url,
    termsUrl: project.terms_url,
  };
}

export function serializeOrganization(
  organization: OrganizationRow,
  memberCount: number,
): ApiOrganizationSummary {
  return {
    slug: organization.slug,
    name: organization.name,
    shortName: organization.short_name,
    iconUrl: organization.icon_url,
    description: organization.description,
    websiteUrl: organization.website_url,
    memberCount,
    createdAt: organization.created_at,
    url: absoluteUrl(`/organizations/${organization.slug}`),
  };
}

export function serializeMember(
  profile: ProfileRow,
  organizations: { slug: string; name: string }[],
): ApiMemberSummary {
  const links = Array.isArray(profile.links)
    ? profile.links.filter(
        (link) =>
          typeof link?.url === "string" &&
          /^https?:\/\//i.test(link.url) &&
          link.url.length <= 500,
      )
    : [];

  return {
    handle: profile.handle,
    displayName: profile.display_name,
    avatarUrl: profile.avatar_url,
    bio: profile.bio,
    links: links.map((link) => ({ label: link.label ?? "", url: link.url })),
    role: profile.role === "admin" ? "admin" : "developer",
    organizations,
    createdAt: profile.created_at,
    url: absoluteUrl(`/members/${profile.handle}`),
  };
}

export function serializePost(post: PostJoined): ApiPostSummary {
  return {
    slug: post.slug,
    title: post.title,
    category: post.category,
    categoryLabel:
      POST_CATEGORY_LABELS[post.category as keyof typeof POST_CATEGORY_LABELS] ??
      POST_CATEGORY_LABELS.announcement,
    excerpt: post.excerpt || excerpt(post.content, 160),
    coverUrl: post.cover_url,
    pinned: post.pinned,
    showOnDashboard: post.show_on_dashboard,
    publishedAt: post.published_at,
    url: absoluteUrl(`/blog/${post.slug}`),
  };
}
