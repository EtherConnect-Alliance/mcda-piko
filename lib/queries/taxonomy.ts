import { cache } from "react";

import { PUBLIC_PROJECT_STATUS_KEYS } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProjectStatusRow, ProjectTypeRow } from "@/lib/types";

export const getProjectTypes = cache(async (includeInactive = false): Promise<ProjectTypeRow[]> => {
  try {
    const supabase = await createSupabaseServerClient();
    let query = supabase.from("project_types").select("*").order("sort", { ascending: false });
    if (!includeInactive) query = query.eq("is_active", true);
    const { data, error } = await query.returns<ProjectTypeRow[]>();
    if (error) throw error;
    return data ?? [];
  } catch {
    return [];
  }
});

export const getProjectStatuses = cache(
  async (includeInactive = false): Promise<ProjectStatusRow[]> => {
    try {
      const supabase = await createSupabaseServerClient();
      let query = supabase.from("project_statuses").select("*").order("sort", { ascending: false });
      if (!includeInactive) query = query.eq("is_active", true);
      const { data, error } = await query.returns<ProjectStatusRow[]>();
      if (error) throw error;
      return data ?? [];
    } catch {
      return [];
    }
  },
);

/** Status keys the public catalogue may show. Falls back to the seeded set if
 *  the taxonomy cannot be read (e.g. before migrations are applied). */
export async function getPublicStatusKeys(): Promise<string[]> {
  const statuses = await getProjectStatuses();
  const keys = statuses
    .filter((status) => status.list_visible && status.detail_visibility === "public")
    .map((status) => status.key);
  return keys.length > 0 ? keys : [...PUBLIC_PROJECT_STATUS_KEYS];
}

export async function getPublicStatuses(): Promise<ProjectStatusRow[]> {
  const statuses = await getProjectStatuses();
  const visible = statuses.filter(
    (status) => status.list_visible && status.detail_visibility === "public",
  );
  return visible.length > 0 ? visible : [];
}

export function statusMap(statuses: ProjectStatusRow[]) {
  return new Map(statuses.map((status) => [status.key, status]));
}
