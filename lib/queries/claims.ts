import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ClaimApplicationRow,
  ClaimTargetType,
  OrganizationRow,
  ProfileRow,
  ProjectRow,
} from "@/lib/types";

function pickOne<T>(value: unknown): T | null {
  if (Array.isArray(value)) return (value[0] as T) ?? null;
  return (value as T) ?? null;
}

export interface AdminClaimApplication extends ClaimApplicationRow {
  applicant: Pick<
    ProfileRow,
    "id" | "handle" | "display_name" | "avatar_url" | "role" | "status"
  > | null;
  project: Pick<ProjectRow, "id" | "name" | "short_id"> | null;
  organization: Pick<OrganizationRow, "id" | "name" | "slug"> | null;
}

export async function getAdminClaimApplications(): Promise<AdminClaimApplication[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("claim_applications")
    .select(
      "*, applicant:profiles!applicant_id(id,handle,display_name,avatar_url,role,status), project:projects!project_id(id,name,short_id), organization:organizations!organization_id(id,name,slug)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    ...(row as unknown as ClaimApplicationRow),
    applicant: pickOne<AdminClaimApplication["applicant"]>(row.applicant),
    project: pickOne<AdminClaimApplication["project"]>(row.project),
    organization: pickOne<AdminClaimApplication["organization"]>(row.organization),
  }));
}

export async function getClaimableOrganizations() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("id,name,slug")
    .eq("status", "active")
    .eq("claimable", true)
    .order("name", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Pick<OrganizationRow, "id" | "name" | "slug">[];
}

export async function hasPendingClaimApplication(
  targetType: ClaimTargetType,
  targetId: string,
  applicantId: string,
) {
  const supabase = await createSupabaseServerClient();
  const targetColumn = targetType === "project" ? "project_id" : "organization_id";
  const { data, error } = await supabase
    .from("claim_applications")
    .select("id")
    .eq(targetColumn, targetId)
    .eq("applicant_id", applicantId)
    .eq("status", "pending")
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}
