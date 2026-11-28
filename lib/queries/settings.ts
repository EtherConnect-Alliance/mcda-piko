import { cache } from "react";

import { SITE } from "@/lib/constants";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SiteSettings } from "@/lib/types";

const FALLBACK: SiteSettings = {
  stage: "preparing",
  announcement: "",
  contact_email: SITE.contactEmail,
  join_open: true,
};

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asBoolean(value: unknown): boolean {
  return value === true || value === "true";
}

/** Reads the key/value settings table once per request. Public pages keep
 *  working (with safe defaults) if the table has not been migrated yet. */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from("site_settings").select("key, value");
    if (error || !data) return FALLBACK;

    const map = new Map<string, unknown>(
      data.map((row: { key: string; value: unknown }) => [row.key, row.value]),
    );

    return {
      stage: map.get("stage") === "live" ? "live" : "preparing",
      announcement: asString(map.get("announcement")),
      contact_email: asString(map.get("contact_email")) || SITE.contactEmail,
      join_open: asBoolean(map.get("join_open")),
    };
  } catch {
    return FALLBACK;
  }
});
