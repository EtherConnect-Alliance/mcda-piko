import type { MetadataRoute } from "next";

import { LEGAL_DOCS, type LegalDocKey } from "@/content/legal";
import { getSiteUrl } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const now = new Date();

  const staticPaths = [
    "/",
    "/about",
    "/projects",
    "/organizations",
    "/members",
    "/awards",
    "/blog",
    "/join",
    ...(Object.keys(LEGAL_DOCS) as LegalDocKey[]).map((doc) => `/legal/${doc}`),
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));

  try {
    const supabase = await createSupabaseServerClient();
    const [{ data: projects }, { data: posts }] = await Promise.all([
      supabase
        .from("projects")
        .select("short_id, updated_at")
        .in("status_key", ["normal", "recommended", "excellent"])
        .limit(500),
      supabase
        .from("posts")
        .select("slug, updated_at")
        .eq("status", "published")
        .limit(500),
    ]);

    for (const project of (projects ?? []) as { short_id: string; updated_at: string }[]) {
      entries.push({
        url: `${base}/projects/${project.short_id}`,
        lastModified: new Date(project.updated_at),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const post of (posts ?? []) as { slug: string; updated_at: string }[]) {
      entries.push({
        url: `${base}/blog/${post.slug}`,
        lastModified: new Date(post.updated_at),
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  } catch {
    // Database not available (e.g. during a cold preview): ship the static map.
  }

  return entries;
}
