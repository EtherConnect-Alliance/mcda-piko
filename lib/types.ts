export type UserRole = "user" | "developer" | "admin";
export type ProfileStatus = "active" | "suspended";
export type OrgRole = "founder" | "admin" | "member";
export type OrgStatus = "pending" | "active" | "rejected" | "suspended";
export type OpenSourceStatus = "full" | "partial" | "closed";
export type PostStatus = "draft" | "published";
export type ApplicationStatus = "pending" | "approved" | "rejected";
export type ClaimTargetType = "project" | "organization";
export type InvitationStatus = "pending" | "accepted" | "declined" | "revoked" | "expired";
export type ProjectDetailVisibility = "public" | "owner" | "admin";
export type ProjectReviewStatus = "pending" | "verified" | "certified";
export type AwardType = "internal" | "open";
export type AwardStatus =
  | "upcoming"
  | "registration"
  | "judging"
  | "announced"
  | "hidden"
  | "unpublished";

export interface ProfileLink {
  label: string;
  url: string;
}

export interface ProfileRow {
  id: string;
  handle: string;
  display_name: string;
  role: UserRole;
  status: ProfileStatus;
  avatar_url: string | null;
  bio: string | null;
  links: ProfileLink[] | null;
  created_at: string;
  updated_at: string;
}

export interface DeveloperApplicationRow {
  id: string;
  user_id: string;
  statement: string;
  portfolio: string | null;
  status: ApplicationStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ClaimApplicationRow {
  id: string;
  target_type: ClaimTargetType;
  project_id: string | null;
  organization_id: string | null;
  applicant_id: string;
  proof: string;
  github_url: string;
  status: ApplicationStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface OrganizationRow {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  icon_url: string | null;
  cover_url: string | null;
  description: string | null;
  website_url: string | null;
  contact: string | null;
  status: OrgStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  founder_id: string | null;
  claimable: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMemberRow {
  org_id: string;
  user_id: string;
  role: OrgRole;
  joined_at: string;
}

export interface OrganizationInvitationRow {
  id: string;
  org_id: string;
  inviter_id: string;
  invitee_id: string;
  role: Exclude<OrgRole, "founder">;
  status: InvitationStatus;
  expires_at: string;
  created_at: string;
}

export interface ProjectTypeRow {
  key: string;
  label: string;
  description: string | null;
  sort: number;
  is_active: boolean;
  created_at: string;
}

export interface ProjectStatusRow {
  key: string;
  label: string;
  description: string | null;
  sort: number;
  tone: string;
  list_visible: boolean;
  detail_visibility: ProjectDetailVisibility;
  owner_settable: boolean;
  is_active: boolean;
  created_at: string;
}

export interface ProjectRow {
  id: string;
  short_id: string;
  name: string;
  short_name: string;
  type_key: string;
  owner_user_id: string | null;
  owner_organization_id: string | null;
  claimable: boolean;
  created_by: string;
  icon_url: string | null;
  cover_url: string | null;
  promo_images: string[];
  readme: string;
  open_source: OpenSourceStatus;
  license: string;
  website_url: string;
  docs_url: string;
  copyright_text: string;
  privacy_url: string;
  terms_url: string;
  status_key: string;
  status_note: string | null;
  review_status: ProjectReviewStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  sort_rank: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectStatusEventRow {
  id: string;
  project_id: string;
  from_key: string | null;
  to_key: string;
  actor_id: string | null;
  note: string | null;
  created_at: string;
}

export interface ProjectMaintainerRow {
  project_id: string;
  user_id: string;
  added_by: string | null;
  created_at: string;
}

export interface ProjectMaintainerView extends ProjectMaintainerRow {
  profile: Pick<
    ProfileRow,
    "id" | "handle" | "display_name" | "avatar_url" | "role" | "status"
  > | null;
}

export interface PostRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  status: PostStatus;
  pinned: boolean;
  show_on_dashboard: boolean;
  author_id: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  stage: "preparing" | "live";
  announcement: string;
  contact_email: string;
  join_open: boolean;
}

export interface PublicProfile {
  handle: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  role: UserRole;
}

export interface PublicOrganization {
  slug: string;
  name: string;
  short_name: string | null;
  icon_url: string | null;
}

export interface ProjectJoined extends ProjectRow {
  type: Pick<ProjectTypeRow, "key" | "label"> | null;
  status: Pick<
    ProjectStatusRow,
    | "key"
    | "label"
    | "tone"
    | "list_visible"
    | "detail_visibility"
    | "owner_settable"
    | "sort"
  > | null;
  owner_user: PublicProfile | null;
  owner_org: (PublicOrganization & Pick<OrganizationRow, "id" | "claimable">) | null;
}

export interface OrganizationWithCounts extends OrganizationRow {
  member_count?: number;
}

export interface PostJoined extends PostRow {
  author: Pick<ProfileRow, "handle" | "display_name" | "avatar_url"> | null;
}

export interface AwardRow {
  id: string;
  name: string;
  type: AwardType;
  status: AwardStatus;
  voting_enabled: boolean;
  award_names: string[];
  description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
