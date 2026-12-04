import { cache } from "react";

import { sanitizeSearchTerm } from "@/lib/text";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PostJoined, PostRow } from "@/lib/types";

const POST_SELECT = `
  *,
  author:profiles!author_id(handle,display_name,avatar_url)
`;

function normalisePost(row: Record<string, unknown>): PostJoined {
  return {
    ...(row as unknown as PostRow),
    author: (row.author as PostJoined["author"]) ?? null,
  };
}

export interface PostListResult {
  items: PostJoined[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getPosts({
  page = 1,
  pageSize = 10,
  category = "",
}: {
  page?: number;
  pageSize?: number;
  category?: string;
} = {}): Promise<PostListResult> {
  const supabase = await createSupabaseServerClient();
  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, Math.min(50, pageSize));

  let query = supabase
    .from("posts")
    .select(POST_SELECT, { count: "exact" })
    .eq("status", "published")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false });

  if (category) query = query.eq("category", category);

  const from = (safePage - 1) * safePageSize;
  const { data, error, count } = await query.range(from, from + safePageSize - 1);
  if (error) throw error;

  const total = count ?? 0;
  return {
    items: ((data ?? []) as unknown as Record<string, unknown>[]).map(normalisePost),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(total / safePageSize)),
  };
}

export async function getLatestPosts(limit = 3): Promise<PostJoined[]> {
  const result = await getPosts({ page: 1, pageSize: limit });
  return result.items;
}

export async function getLatestAnnouncement(): Promise<{
  slug: string;
  title: string;
  description: string | null;
} | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .select("slug,title,excerpt")
    .eq("status", "published")
    .eq("show_on_dashboard", true)
    .in("category", ["announcement", "change"])
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data
    ? { slug: data.slug, title: data.title, description: data.excerpt || null }
    : null;
}

export const getPostBySlug = cache(async (slug: string): Promise<PostJoined | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("slug", slug.trim().toLowerCase())
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return normalisePost(data as Record<string, unknown>);
});

export const getPostById = cache(async (id: string): Promise<PostJoined | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return normalisePost(data as Record<string, unknown>);
});

export async function getAdminPosts(q = ""): Promise<PostJoined[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("posts")
    .select(POST_SELECT)
    .order("created_at", { ascending: false })
    .limit(100);

  const term = sanitizeSearchTerm(q);
  if (term) query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`);

  const { data, error } = await query;
  if (error) return [];
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(normalisePost);
}
