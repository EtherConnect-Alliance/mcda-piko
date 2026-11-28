import { cache } from "react";
import { notFound, redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/types";

export interface CurrentUser {
  authId: string;
  email: string | null;
  profile: ProfileRow;
}

/**
 * Resolves the signed-in member and their profile once per request.
 * Suspended or profile-less accounts are treated as signed out for the UI.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  if (!profile || profile.status !== "active") return null;

  return { authId: user.id, email: user.email ?? null, profile };
});

export function isAdmin(user: CurrentUser | null): boolean {
  return user?.profile.role === "admin";
}

export function isDeveloper(user: CurrentUser | null): boolean {
  return user?.profile.role === "developer" || user?.profile.role === "admin";
}

/** Page guard: sends anonymous visitors to the login screen. */
export async function requireUser(nextPath?: string) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}

/** Page guard: administrators only. Non-admins get a 404 so the route is not
 *  even discoverable. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}

/** Page guard: verified developers (and admins). Unverified members are sent
 *  to the verification page instead of seeing a raw 403. */
export async function requireDeveloper() {
  const user = await requireUser();
  if (!isDeveloper(user)) redirect("/dashboard/verification");
  return user;
}

export function displayName(user: CurrentUser) {
  return user.profile.display_name || user.profile.handle;
}
