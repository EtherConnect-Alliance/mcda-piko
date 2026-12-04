import { cache } from "react";

import { sanitizeSearchTerm } from "@/lib/text";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  OrganizationInvitationRow,
  OrganizationMemberRow,
  OrganizationRow,
  ProfileRow,
} from "@/lib/types";

const MEMBER_SELECT = `
  role,
  joined_at,
  profile:profiles!user_id(id,handle,display_name,avatar_url,bio,role,status)
`;

function pickOne<T>(value: unknown): T | null {
  if (Array.isArray(value)) return (value[0] as T) ?? null;
  return (value as T) ?? null;
}

export interface OrganizationListResult {
  items: OrganizationRow[];
  memberCounts: Record<string, number>;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getOrganizations({
  q = "",
  page = 1,
  pageSize = 24,
}: {
  q?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<OrganizationListResult> {
  const supabase = await createSupabaseServerClient();
  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, Math.min(100, pageSize));

  let query = supabase
    .from("organizations")
    .select("*", { count: "exact" })
    .eq("status", "active")
    .order("created_at", { ascending: false });

  const term = sanitizeSearchTerm(q);
  if (term) {
    query = query.or(`name.ilike.%${term}%,short_name.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const from = (safePage - 1) * safePageSize;
  const { data, error, count } = await query.range(from, from + safePageSize - 1);
  if (error) throw error;

  const items = (data ?? []) as unknown as OrganizationRow[];
  const memberCounts: Record<string, number> = {};

  if (items.length > 0) {
    const { data: members } = await supabase
      .from("organization_members")
      .select("org_id")
      .in(
        "org_id",
        items.map((org) => org.id),
      );
    for (const row of (members ?? []) as { org_id: string }[]) {
      memberCounts[row.org_id] = (memberCounts[row.org_id] ?? 0) + 1;
    }
  }

  const total = count ?? 0;
  return {
    items,
    memberCounts,
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(total / safePageSize)),
  };
}

/** Public lookup: only active organizations are visible. */
export const getOrganizationBySlug = cache(async (slug: string): Promise<OrganizationRow | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .ilike("slug", slug)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  return (data as OrganizationRow | null) ?? null;
});

/** Dashboard lookup: members and admins may see pending / rejected orgs. */
export const getOrganizationById = cache(async (id: string): Promise<OrganizationRow | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as OrganizationRow | null) ?? null;
});

export interface OrganizationMemberView {
  role: OrganizationMemberRow["role"];
  joined_at: string;
  profile: Pick<
    ProfileRow,
    "id" | "handle" | "display_name" | "avatar_url" | "bio" | "role" | "status"
  > | null;
}

export async function getOrganizationMembers(orgId: string): Promise<OrganizationMemberView[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select(MEMBER_SELECT)
    .eq("org_id", orgId)
    .order("joined_at", { ascending: true });
  if (error) return [];

  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    role: row.role as OrganizationMemberRow["role"],
    joined_at: row.joined_at as string,
    profile: pickOne<OrganizationMemberView["profile"]>(row.profile),
  }));
}

export interface OrganizationAdminOption {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
}

/** Founder/admin accounts per organization, used to pick a project's primary
 *  owner. Only active accounts are returned. */
export async function getOrganizationAdmins(
  orgIds: string[],
): Promise<Record<string, OrganizationAdminOption[]>> {
  const unique = [...new Set(orgIds.filter(Boolean))];
  if (unique.length === 0) return {};

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("org_id, profile:profiles!user_id(id,handle,display_name,avatar_url,status)")
    .in("org_id", unique)
    .in("role", ["founder", "admin"]);

  if (error) return {};

  const map: Record<string, OrganizationAdminOption[]> = {};
  for (const row of (data ?? []) as unknown as Record<string, unknown>[]) {
    const profile = pickOne<{
      id: string;
      handle: string;
      display_name: string;
      avatar_url: string | null;
      status: string;
    }>(row.profile);
    if (!profile || profile.status !== "active") continue;
    const orgId = row.org_id as string;
    const list = map[orgId] ?? [];
    list.push({
      id: profile.id,
      handle: profile.handle,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
    });
    map[orgId] = list;
  }

  return map;
}

export interface MembershipView {
  role: OrganizationMemberRow["role"];
  organization: OrganizationRow | null;
}

export const getMyOrganizations = cache(async (userId: string): Promise<MembershipView[]> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("role, organization:organizations(*)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true });
  if (error) return [];

  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    role: row.role as OrganizationMemberRow["role"],
    organization: pickOne<OrganizationRow>(row.organization),
  }));
});

export async function getOrganizationIdsForUser(userId: string): Promise<string[]> {
  const memberships = await getMyOrganizations(userId);
  return memberships
    .filter((membership) => membership.organization)
    .map((membership) => membership.organization!.id);
}

export interface InvitationView extends OrganizationInvitationRow {
  org: Pick<OrganizationRow, "slug" | "name" | "icon_url" | "status"> | null;
  inviter: Pick<ProfileRow, "handle" | "display_name"> | null;
  invitee?: Pick<ProfileRow, "handle" | "display_name"> | null;
}

export const getPendingInvitations = cache(async (userId: string): Promise<InvitationView[]> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_invitations")
    .select(
      "*, org:organizations!org_id(slug,name,icon_url,status), inviter:profiles!inviter_id(handle,display_name)",
    )
    .eq("invitee_id", userId)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  if (error) return [];
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    ...(row as unknown as OrganizationInvitationRow),
    org: pickOne<InvitationView["org"]>(row.org),
    inviter: pickOne<InvitationView["inviter"]>(row.inviter),
  }));
});

export async function getOrganizationInvitations(orgId: string): Promise<InvitationView[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_invitations")
    .select(
      "*, org:organizations!org_id(slug,name,icon_url,status), inviter:profiles!inviter_id(handle,display_name), invitee:profiles!invitee_id(handle,display_name)",
    )
    .eq("org_id", orgId)
    .in("status", ["pending", "accepted", "declined"])
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) return [];
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    ...(row as unknown as OrganizationInvitationRow),
    org: pickOne<InvitationView["org"]>(row.org),
    inviter: pickOne<InvitationView["inviter"]>(row.inviter),
    invitee: pickOne<InvitationView["invitee"]>(row.invitee),
  }));
}

export async function findProfileByHandle(handle: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, handle, display_name, role, status, avatar_url")
    .eq("handle", handle.trim().toLowerCase())
    .maybeSingle();
  return data as
    | Pick<ProfileRow, "id" | "handle" | "display_name" | "role" | "status" | "avatar_url">
    | null;
}
