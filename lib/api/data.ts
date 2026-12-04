import { PUBLIC_PROJECT_STATUS_KEYS, REVIEW_STATUS_LABELS } from "@/lib/constants";
import { createSupabaseAnonClient } from "@/lib/supabase/server";
import {
  PROJECT_SELECT,
  normaliseProject,
} from "@/lib/queries/projects";
import type {
  OrganizationRow,
  PostJoined,
  ProfileRow,
  ProjectJoined,
} from "@/lib/types";

import { ApiParamError } from "./respond";
import type { ListQuery } from "./params";
import {
  SORT_OPTIONS,
  CATEGORY_OPTIONS,
  OPEN_SOURCE_OPTIONS,
  SITE_META,
} from "./schemas";
import {
  serializeMember,
  serializeOrganization,
  serializePost,
  serializeProjectDetail,
  serializeProjectSummary,
  type ApiMemberSummary,
  type ApiPostSummary,
  type ApiProjectSummary,
} from "./serialize";

type SupabaseAnon = ReturnType<typeof createSupabaseAnonClient>;

export interface ApiList<T> {
  items: T[];
  total: number;
}

function pickOne<T>(value: unknown): T | null {
  if (Array.isArray(value)) return (value[0] as T) ?? null;
  return (value as T) ?? null;
}

async function publicStatusKeys(supabase: SupabaseAnon) {
  const { data } = await supabase
    .from("project_statuses")
    .select("key")
    .eq("is_active", true)
    .eq("list_visible", true)
    .eq("detail_visibility", "public");

  const keys = (data ?? []).map((row: { key: string }) => row.key);
  return keys.length > 0 ? keys : [...PUBLIC_PROJECT_STATUS_KEYS];
}

export async function apiProjects(
  query: ListQuery,
  base: { page?: number; pageSize?: number } = {},
): Promise<ApiList<ApiProjectSummary>> {
  const supabase = createSupabaseAnonClient();
  const keys = await publicStatusKeys(supabase);

  if (query.type) {
    const { data: type } = await supabase
      .from("project_types")
      .select("key")
      .eq("key", query.type)
      .eq("is_active", true)
      .maybeSingle();
    if (!type) throw new ApiParamError("type", `未知的项目类型：${query.type}`);
  }

  const page = base.page ?? query.page;
  const pageSize = base.pageSize ?? query.pageSize;

  let request = supabase
    .from("projects")
    .select(PROJECT_SELECT, { count: "exact" })
    .in("status_key", query.status ? [query.status] : keys);

  if (query.type) request = request.eq("type_key", query.type);
  if (query.openSource) request = request.eq("open_source", query.openSource);

  if (query.organization) {
    const { data: organization } = await supabase
      .from("organizations")
      .select("id")
      .ilike("slug", query.organization)
      .eq("status", "active")
      .maybeSingle();
    if (!organization) return { items: [], total: 0 };
    request = request.eq("owner_organization_id", organization.id);
  }

  if (query.owner) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("handle", query.owner.toLowerCase())
      .in("role", ["developer", "admin"])
      .eq("status", "active")
      .maybeSingle();
    if (!profile) return { items: [], total: 0 };

    const { data: maintainerRows } = await supabase
      .from("project_maintainers")
      .select("project_id")
      .eq("user_id", profile.id);
    const maintainerIds = (maintainerRows ?? []).map(
      (row: { project_id: string }) => row.project_id,
    );
    const ownerFilters = [`owner_user_id.eq.${profile.id}`];
    if (maintainerIds.length > 0) {
      ownerFilters.push(`id.in.(${maintainerIds.join(",")})`);
    }
    request = request.or(ownerFilters.join(","));
  }

  const term = query.q?.replace(/[%_,()'"\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 64);
  if (term) {
    request = request.or(`name.ilike.%${term}%,short_name.ilike.%${term}%,readme.ilike.%${term}%`);
  }

  if (query.sort === "name") request = request.order("name", { ascending: true });
  else if (query.sort === "newest") request = request.order("created_at", { ascending: false });
  else request = request.order("sort_rank", { ascending: false }).order("created_at", { ascending: false });

  const from = (page - 1) * pageSize;
  const { data, error, count } = await request.range(from, from + pageSize - 1);
  if (error) throw error;

  const items = ((data ?? []) as unknown as Record<string, unknown>[]).map((row) =>
    serializeProjectSummary(normaliseProject(row)),
  );
  return { items, total: count ?? 0 };
}

export async function apiProject(shortId: string) {
  const supabase = createSupabaseAnonClient();
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .ilike("short_id", shortId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return serializeProjectDetail(normaliseProject(data as Record<string, unknown>));
}

export async function apiOrganizations(opts: {
  page: number;
  pageSize: number;
  q?: string;
}): Promise<ApiList<ReturnType<typeof serializeOrganization>>> {
  const supabase = createSupabaseAnonClient();
  const from = (opts.page - 1) * opts.pageSize;

  let request = supabase
    .from("organizations")
    .select("*", { count: "exact" })
    .eq("status", "active")
    .order("created_at", { ascending: false });

  const term = opts.q?.replace(/[%_,()'"\\]/g, " ").trim().slice(0, 64);
  if (term) request = request.or(`name.ilike.%${term}%,short_name.ilike.%${term}%`);

  const { data, error, count } = await request.range(from, from + opts.pageSize - 1);
  if (error) throw error;

  const organizations = (data ?? []) as unknown as OrganizationRow[];
  const counts = new Map<string, number>();

  if (organizations.length > 0) {
    const { data: members } = await supabase
      .from("organization_members")
      .select("org_id")
      .in(
        "org_id",
        organizations.map((organization) => organization.id),
      );
    for (const row of (members ?? []) as { org_id: string }[]) {
      counts.set(row.org_id, (counts.get(row.org_id) ?? 0) + 1);
    }
  }

  return {
    items: organizations.map((organization) =>
      serializeOrganization(organization, counts.get(organization.id) ?? 0),
    ),
    total: count ?? 0,
  };
}

export async function apiOrganization(slug: string) {
  const supabase = createSupabaseAnonClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .ilike("slug", slug)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const organization = data as OrganizationRow;

  const [{ data: members }, projects] = await Promise.all([
    supabase
      .from("organization_members")
      .select("role, joined_at, profile:profiles!user_id(handle,display_name,avatar_url,role,status)")
      .eq("org_id", organization.id)
      .order("joined_at", { ascending: true }),
    apiProjects(
      {
        page: 1,
        pageSize: 20,
        sort: "rank",
        organization: organization.slug,
      },
      { page: 1, pageSize: 20 },
    ),
  ]);

  const memberRows = ((members ?? []) as unknown as Record<string, unknown>[]).map((row) => {
    const profile = pickOne<{
      handle: string;
      display_name: string;
      avatar_url: string | null;
      role: string;
      status: string;
    }>(row.profile);
    return {
      handle: profile?.handle ?? "",
      displayName: profile?.display_name ?? "已停用成员",
      avatarUrl: profile?.avatar_url ?? null,
      role: row.role as "founder" | "admin" | "member",
    };
  });

  return {
    ...serializeOrganization(organization, memberRows.length),
    members: memberRows,
    projects: projects.items,
  };
}

export async function apiMembers(opts: {
  page: number;
  pageSize: number;
  q?: string;
}): Promise<ApiList<ApiMemberSummary>> {
  const supabase = createSupabaseAnonClient();
  const from = (opts.page - 1) * opts.pageSize;

  let request = supabase
    .from("profiles")
    .select("*", { count: "exact" })
    .in("role", ["developer", "admin"])
    .eq("status", "active")
    .order("created_at", { ascending: false });

  const term = opts.q?.replace(/[%_,()'"\\]/g, " ").trim().slice(0, 64);
  if (term) request = request.or(`display_name.ilike.%${term}%,handle.ilike.%${term}%`);

  const { data, error, count } = await request.range(from, from + opts.pageSize - 1);
  if (error) throw error;

  const profiles = (data ?? []) as unknown as ProfileRow[];
  const orgsByUser = new Map<string, { slug: string; name: string }[]>();

  if (profiles.length > 0) {
    const { data: memberships } = await supabase
      .from("organization_members")
      .select("user_id, organization:organizations!org_id(slug,name,status)")
      .in(
        "user_id",
        profiles.map((profile) => profile.id),
      );

    for (const row of (memberships ?? []) as unknown as Record<string, unknown>[]) {
      const organization = pickOne<{ slug: string; name: string; status: string }>(row.organization);
      if (!organization || organization.status !== "active") continue;
      const userId = row.user_id as string;
      const list = orgsByUser.get(userId) ?? [];
      list.push({ slug: organization.slug, name: organization.name });
      orgsByUser.set(userId, list);
    }
  }

  return {
    items: profiles.map((profile) => serializeMember(profile, orgsByUser.get(profile.id) ?? [])),
    total: count ?? 0,
  };
}

export async function apiMember(handle: string) {
  const supabase = createSupabaseAnonClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("handle", handle.toLowerCase())
    .in("role", ["developer", "admin"])
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const profile = data as ProfileRow;
  const [{ data: memberships }, projects] = await Promise.all([
    supabase
      .from("organization_members")
      .select("organization:organizations!org_id(slug,name,status)")
      .eq("user_id", profile.id),
    apiProjects(
      { page: 1, pageSize: 20, sort: "rank", owner: profile.handle },
      { page: 1, pageSize: 20 },
    ),
  ]);

  const organizations = ((memberships ?? []) as unknown as Record<string, unknown>[])
    .map((row) => pickOne<{ slug: string; name: string; status: string }>(row.organization))
    .filter(
      (organization): organization is { slug: string; name: string; status: string } =>
        Boolean(organization && organization.status === "active"),
    )
    .map((organization) => ({ slug: organization.slug, name: organization.name }));

  return {
    ...serializeMember(profile, organizations),
    projects: projects.items,
  };
}

export async function apiPosts(opts: {
  page: number;
  pageSize: number;
  category?: string;
}): Promise<ApiList<ApiPostSummary>> {
  const supabase = createSupabaseAnonClient();
  const from = (opts.page - 1) * opts.pageSize;

  let request = supabase
    .from("posts")
    .select("*, author:profiles!author_id(handle,display_name,avatar_url)", { count: "exact" })
    .eq("status", "published")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false });

  if (opts.category) request = request.eq("category", opts.category);

  const { data, error, count } = await request.range(from, from + opts.pageSize - 1);
  if (error) throw error;

  const items = ((data ?? []) as unknown as Record<string, unknown>[]).map((row) =>
    serializePost({
      ...(row as unknown as PostJoined),
      author: pickOne<PostJoined["author"]>(row.author),
    }),
  );
  return { items, total: count ?? 0 };
}

export async function apiPost(slug: string) {
  const supabase = createSupabaseAnonClient();
  const { data, error } = await supabase
    .from("posts")
    .select("*, author:profiles!author_id(handle,display_name,avatar_url)")
    .eq("slug", slug.toLowerCase())
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const row = data as Record<string, unknown>;
  const post: PostJoined = {
    ...(row as unknown as PostJoined),
    author: pickOne<PostJoined["author"]>(row.author),
  };

  return {
    ...serializePost(post),
    content: post.content,
    author: post.author
      ? { displayName: post.author.display_name, handle: post.author.handle ?? null }
      : null,
  };
}

export async function apiStats() {
  const supabase = createSupabaseAnonClient();
  const keys = await publicStatusKeys(supabase);

  const [projects, developers, organizations] = await Promise.all([
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .in("status_key", keys),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .in("role", ["developer", "admin"])
      .eq("status", "active"),
    supabase
      .from("organizations")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
  ]);

  return {
    projects: projects.count ?? 0,
    developers: developers.count ?? 0,
    organizations: organizations.count ?? 0,
  };
}

export async function apiMeta() {
  const supabase = createSupabaseAnonClient();

  const [{ data: types }, { data: statuses }, { data: settings }] = await Promise.all([
    supabase
      .from("project_types")
      .select("key,label,description")
      .eq("is_active", true)
      .order("sort", { ascending: false }),
    supabase
      .from("project_statuses")
      .select("key,label,tone,description")
      .eq("is_active", true)
      .eq("list_visible", true)
      .eq("detail_visibility", "public")
      .order("sort", { ascending: false }),
    supabase.from("site_settings").select("key,value"),
  ]);

  const settingMap = new Map<string, unknown>(
    ((settings ?? []) as { key: string; value: unknown }[]).map((row) => [row.key, row.value]),
  );

  return {
    apiVersion: 1 as const,
    stage: settingMap.get("stage") === "live" ? ("live" as const) : ("preparing" as const),
    site: SITE_META,
    types: (types ?? []) as { key: string; label: string; description: string | null }[],
    statuses: (statuses ?? []) as {
      key: string;
      label: string;
      tone: string;
      description: string | null;
    }[],
    reviewStatuses: Object.entries(REVIEW_STATUS_LABELS).map(([key, label]) => ({
      key,
      label,
    })),
    categories: CATEGORY_OPTIONS,
    openSourceOptions: OPEN_SOURCE_OPTIONS,
    sortOptions: SORT_OPTIONS.map((option) => ({ key: option.key, label: option.label })),
  };
}

export function projectPageMeta(total: number, page: number, pageSize: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export type { ProjectJoined };
