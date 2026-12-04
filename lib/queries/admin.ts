import { cache } from "react";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PROJECT_SELECT, normaliseProject } from "@/lib/queries/projects";
import type {
  DeveloperApplicationRow,
  OrganizationRow,
  ProfileRow,
  ProjectJoined,
} from "@/lib/types";

export interface AdminApplication extends DeveloperApplicationRow {
  profile: Pick<
    ProfileRow,
    "id" | "handle" | "display_name" | "avatar_url" | "role" | "status"
  > | null;
}

export interface AdminProjectListResult {
  items: ProjectJoined[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getAdminProjects({
  status = "",
  review = "",
  q = "",
  page = 1,
  pageSize = 20,
}: {
  status?: string;
  review?: string;
  q?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<AdminProjectListResult> {
  const supabase = await createSupabaseServerClient();
  let request = supabase
    .from("projects")
    .select(PROJECT_SELECT, { count: "exact" })
    .order("updated_at", { ascending: false });

  if (status) request = request.eq("status_key", status);
  if (review) request = request.eq("review_status", review);
  const term = q.replace(/[%_,()'"\\]/g, " ").trim().slice(0, 64);
  if (term) request = request.or(`name.ilike.%${term}%,short_id.ilike.%${term}%`);

  const requestedPage = Math.max(1, Math.min(10000, page));
  const safePageSize = Math.max(1, Math.min(100, pageSize));
  let resolvedPage = requestedPage;
  const firstPage = await request.range(
    (resolvedPage - 1) * safePageSize,
    resolvedPage * safePageSize - 1,
  );
  if (firstPage.error) throw firstPage.error;

  let data = firstPage.data;
  const total = firstPage.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  if (resolvedPage > totalPages) {
    resolvedPage = totalPages;
    const result = await request.range(
      (resolvedPage - 1) * safePageSize,
      resolvedPage * safePageSize - 1,
    );
    if (result.error) throw result.error;
    data = result.data;
  }
  return {
    items: ((data ?? []) as unknown as Record<string, unknown>[]).map(normaliseProject),
    total,
    page: resolvedPage,
    pageSize: safePageSize,
    totalPages,
  };
}

export async function getAdminApplications(): Promise<AdminApplication[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("developer_applications")
    .select(
      "*, profile:profiles!user_id(id,handle,display_name,avatar_url,role,status)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return [];
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    ...(row as unknown as DeveloperApplicationRow),
    profile: (row.profile as AdminApplication["profile"]) ?? null,
  }));
}

export async function getAllOrganizations(): Promise<OrganizationRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return (data ?? []) as unknown as OrganizationRow[];
}

export interface AdminUserRow {
  id: string;
  email: string | null;
  handle: string;
  display_name: string;
  role: string;
  status: string;
  created_at: string;
}

export interface AdminUserListResult {
  items: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getAdminUsers({
  q = "",
  page = 1,
  pageSize = 20,
}: {
  q?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<AdminUserListResult> {
  const supabase = await createSupabaseServerClient();
  const requestedPage = Math.max(1, Math.min(10000, page));
  const safePageSize = Math.max(1, Math.min(100, pageSize));
  const query = q.trim().slice(0, 100);
  const countResult = await supabase.rpc("admin_count_users", { p_query: query });
  if (countResult.error) throw countResult.error;

  const total = Number(countResult.data ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const resolvedPage = Math.min(requestedPage, totalPages);
  const usersResult = await supabase.rpc("admin_search_users_page", {
    p_query: query,
    p_limit: safePageSize,
    p_offset: (resolvedPage - 1) * safePageSize,
  });
  if (usersResult.error) throw usersResult.error;

  return {
    items: (usersResult.data ?? []) as AdminUserRow[],
    total,
    page: resolvedPage,
    pageSize: safePageSize,
    totalPages,
  };
}

export const getAdminCounts = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const [applications, organizations, claims, pendingReviews, blocked, users, awards] =
    await Promise.all([
      supabase
        .from("developer_applications")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("organizations")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("claim_applications")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("review_status", "pending"),
      supabase
        .from("projects")
        .select("id", { count: "exact", head: true })
        .eq("status_key", "blocked"),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("awards").select("id", { count: "exact", head: true }),
    ]);

  return {
    pendingApplications: applications.count ?? 0,
    pendingOrganizations: organizations.count ?? 0,
    pendingClaims: claims.count ?? 0,
    pendingProjectReviews: pendingReviews.count ?? 0,
    blockedProjects: blocked.count ?? 0,
    users: users.count ?? 0,
    awards: awards.count ?? 0,
  };
});
