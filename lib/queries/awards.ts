import { cache } from "react";

import { PUBLIC_AWARD_STATUSES } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AwardRow } from "@/lib/types";

function normaliseAward(row: Record<string, unknown>): AwardRow {
  return {
    ...(row as unknown as AwardRow),
    award_names: Array.isArray(row.award_names)
      ? row.award_names.filter((name): name is string => typeof name === "string")
      : [],
  };
}

export const getPublicAwards = cache(async (): Promise<AwardRow[]> => {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("awards")
      .select("*")
      .in("status", [...PUBLIC_AWARD_STATUSES])
      .order("created_at", { ascending: false });
    if (error) return [];
    return ((data ?? []) as unknown as Record<string, unknown>[]).map(normaliseAward);
  } catch {
    // The awards page keeps its editorial content before migrations run.
    return [];
  }
});

export async function getAdminAwards(): Promise<AwardRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("awards")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return [];
  return ((data ?? []) as unknown as Record<string, unknown>[]).map(normaliseAward);
}

export const getAwardById = cache(async (id: string): Promise<AwardRow | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("awards")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  if (!data) return null;
  return normaliseAward(data as Record<string, unknown>);
});
