import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { isAdmin, requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { initials } from "@/lib/format";
import { getAdminCounts } from "@/lib/queries/admin";
import { getPendingInvitations } from "@/lib/queries/organizations";
import { getLatestAnnouncement } from "@/lib/queries/posts";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/dashboard");
  const admin = isAdmin(user);

  const [invitations, adminCounts, announcement] = await Promise.all([
    getPendingInvitations(user.authId),
    admin ? getAdminCounts() : Promise.resolve(null),
    getLatestAnnouncement(),
  ]);

  const counts = {
    invitations: invitations.length,
    pendingApplications: adminCounts?.pendingApplications ?? 0,
    pendingOrganizations: adminCounts?.pendingOrganizations ?? 0,
    pendingClaims: adminCounts?.pendingClaims ?? 0,
    pendingProjectReviews: adminCounts?.pendingProjectReviews ?? 0,
  };

  return (
    <DashboardShell
      user={{
        displayName: user.profile.display_name,
        handle: user.profile.handle,
        avatarUrl: user.profile.avatar_url,
        initials: initials(user.profile.display_name),
        roleLabel: ROLE_LABELS[user.profile.role],
      }}
      isAdmin={admin}
      counts={counts}
      announcement={announcement}
    >
      {children}
    </DashboardShell>
  );
}
