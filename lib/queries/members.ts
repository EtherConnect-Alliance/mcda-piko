import { cache } from "react";

import { sanitizeSearchTerm } from "@/lib/text";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DeveloperApplicationRow, OrganizationRow, ProfileRow } from "@/lib/types";

export interface MemberListResult {
  items: ProfileRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getMembers({
  q = "",
  page = 1,
  pageSize = 24,
}: {
  q?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<MemberListResult> {
  const supabase = await createSupabaseServerClient();
  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, Math.min(100, pageSize));

  let query = supabase
    .from("profiles")
    .select("*", { count: "exact" })
    .in("role", ["developer", "admin"])
    .eq("status", "active")
    .order("created_at", { ascending: false });

  const term = sanitizeSearchTerm(q);
  if (term) {
    query = query.or(`display_name.ilike.%${term}%,handle.ilike.%${term}%,bio.ilike.%${term}%`);
  }

  const from = (safePage - 1) * safePageSize;
  const { data, error, count } = await query.range(from, from + safePageSize - 1);
  if (error) throw error;

  const total = count ?? 0;
  return {
    items: (data ?? []) as unknown as ProfileRow[],
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(total / safePageSize)),
  };
}

export const getMemberByHandle = cache(async (handle: string): Promise<ProfileRow | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("handle", handle.trim().toLowerCase())
    .in("role", ["developer", "admin"])
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  return (data as ProfileRow | null) ?? null;
});

export async function getMemberOrganizations(userId: string): Promise<OrganizationRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("organization:organizations(*)")
    .eq("user_id", userId);
  if (error) return [];
  return ((data ?? []) as unknown as { organization: OrganizationRow | null }[])
    .map((row) => row.organization)
    .filter((org): org is OrganizationRow => Boolean(org && org.status === "active"));
}

export async function getMemberCount(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .in("role", ["developer", "admin"])
    .eq("status", "active");
  return count ?? 0;
}

export async function getOrganizationCount(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count } = await supabase
    .from("organizations")
    .select("id", { count: "exact", head: true })
    .eq("status", "active");
  return count ?? 0;
}

export async function getDeveloperApplication(
  userId: string,
): Promise<DeveloperApplicationRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("developer_applications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return (data as DeveloperApplicationRow | null) ?? null;
}

export async function isHandleTaken(handle: string, excludeUserId?: string) {
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("profiles").select("id").eq("handle", handle.toLowerCase());
  if (excludeUserId) query = query.neq("id", excludeUserId);
  const { data } = await query.limit(1);
  return (data ?? []).length > 0;
}
