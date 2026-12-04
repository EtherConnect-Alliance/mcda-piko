import { cache } from "react";

import { sanitizeSearchTerm } from "@/lib/text";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProjectJoined, ProjectMaintainerView, ProjectRow, ProjectStatusEventRow } from "@/lib/types";

import { getPublicStatusKeys } from "./taxonomy";

export const PROJECT_SELECT = `
  *,
  type:project_types(key,label),
  status:project_statuses(key,label,tone,list_visible,detail_visibility,owner_settable,sort),
  owner_user:profiles!owner_user_id(handle,display_name,avatar_url,bio,role),
  owner_org:organizations!owner_organization_id(id,slug,name,short_name,icon_url,claimable)
`;

// Supabase embeds a to-one relation as an object, but the untyped client types
// it loosely; normalise arrays defensively in case a constraint hint changes
// the cardinality inference.
export function normaliseProject(row: Record<string, unknown>): ProjectJoined {
  const pick = <T>(value: unknown): T | null => {
    if (Array.isArray(value)) return (value[0] as T) ?? null;
    return (value as T) ?? null;
  };
  return {
    ...(row as unknown as ProjectRow),
    promo_images: Array.isArray(row.promo_images)
      ? row.promo_images.filter((image): image is string => typeof image === "string")
      : [],
    type: pick<ProjectJoined["type"]>(row.type),
    status: pick<ProjectJoined["status"]>(row.status),
    owner_user: pick<ProjectJoined["owner_user"]>(row.owner_user),
    owner_org: pick<ProjectJoined["owner_org"]>(row.owner_org),
  };
}

export interface ProjectListOptions {
  q?: string;
  type?: string;
  status?: string;
  review?: string;
  openSource?: string;
  organizationId?: string;
  ownerUserId?: string;
  sort?: "rank" | "newest" | "name";
  page?: number;
  pageSize?: number;
}

export interface ProjectListResult {
  items: ProjectJoined[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getProjectList(options: ProjectListOptions = {}): Promise<ProjectListResult> {
  const page = Math.max(1, Math.min(10000, options.page ?? 1));
  const pageSize = Math.max(1, Math.min(100, options.pageSize ?? 12));
  const supabase = await createSupabaseServerClient();
  const publicKeys = await getPublicStatusKeys();

  let query = supabase
    .from("projects")
    .select(PROJECT_SELECT, { count: "exact" })
    .in("status_key", options.status ? [options.status] : publicKeys);

  if (options.type) query = query.eq("type_key", options.type);
  if (options.review) query = query.eq("review_status", options.review);
  if (options.openSource) query = query.eq("open_source", options.openSource);
  if (options.organizationId) query = query.eq("owner_organization_id", options.organizationId);
  if (options.ownerUserId) {
    const maintainerIds = await getMaintainerProjectIds(options.ownerUserId);
    const ownerFilters = [`owner_user_id.eq.${options.ownerUserId}`];
    if (maintainerIds.length > 0) {
      ownerFilters.push(`id.in.(${maintainerIds.join(",")})`);
    }
    query = query.or(ownerFilters.join(","));
  }

  const q = sanitizeSearchTerm(options.q);
  if (q) {
    query = query.or(`name.ilike.%${q}%,short_name.ilike.%${q}%,readme.ilike.%${q}%`);
  }

  if (options.sort === "name") {
    query = query.order("name", { ascending: true });
  } else if (options.sort === "newest") {
    query = query.order("created_at", { ascending: false });
  } else {
    query = query.order("sort_rank", { ascending: false }).order("created_at", { ascending: false });
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;

  const total = count ?? 0;
  return {
    items: ((data ?? []) as unknown as Record<string, unknown>[]).map(normaliseProject),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export const getProjectByShortId = cache(async (shortId: string): Promise<ProjectJoined | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .ilike("short_id", shortId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return normaliseProject(data as Record<string, unknown>);
});

export const getProjectById = cache(async (id: string): Promise<ProjectJoined | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return normaliseProject(data as Record<string, unknown>);
});

export async function getFeaturedProjects(limit = 6): Promise<ProjectJoined[]> {
  const result = await getProjectList({ sort: "rank", page: 1, pageSize: limit });
  return result.items;
}

export async function getLatestProjects(limit = 6): Promise<ProjectJoined[]> {
  const result = await getProjectList({ sort: "newest", page: 1, pageSize: limit });
  return result.items;
}

export async function getProjectsByIds(ids: string[]): Promise<ProjectJoined[]> {
  if (ids.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("projects").select(PROJECT_SELECT).in("id", ids);
  if (error) throw error;
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(normaliseProject);
}

/** Dashboard list: everything the member can manage (personal + org projects),
 *  including hidden rows the public queries deliberately exclude. */
export async function getManageableProjects(
  userId: string,
  organizationIds: string[],
): Promise<ProjectJoined[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("projects").select(PROJECT_SELECT);
  const filters = [`owner_user_id.eq.${userId}`];
  const maintainerIds = await getMaintainerProjectIds(userId);
  if (maintainerIds.length > 0) {
    filters.push(`id.in.(${maintainerIds.join(",")})`);
  }
  if (organizationIds.length > 0) {
    filters.push(`owner_organization_id.in.(${organizationIds.join(",")})`);
  }
  query = query.or(filters.join(",")).order("updated_at", { ascending: false });
  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(normaliseProject);
}

export async function getProjectStatusEvents(projectId: string): Promise<ProjectStatusEventRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("project_status_events")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as unknown as ProjectStatusEventRow[];
}

export async function getProjectMaintainers(
  projectId: string,
): Promise<ProjectMaintainerView[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("project_maintainers")
    .select(
      "project_id,user_id,added_by,created_at,profile:profiles!user_id(id,handle,display_name,avatar_url,role,status)",
    )
    .eq("project_id", projectId)
    .order("created_at", { ascending: true });
  if (error) return [];

  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    ...(row as unknown as ProjectMaintainerView),
    profile: (Array.isArray(row.profile)
      ? row.profile[0]
      : row.profile) as ProjectMaintainerView["profile"],
  }));
}

export async function getMaintainerProjectIds(userId: string): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("project_maintainers")
    .select("project_id")
    .eq("user_id", userId);
  if (error) return [];
  return ((data ?? []) as { project_id: string }[]).map((row) => row.project_id);
}

export async function getProjectCount(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const keys = await getPublicStatusKeys();
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .in("status_key", keys);
  return count ?? 0;
}
