import { Chip } from "@/components/base/badges/chip";
import { SubmitButton } from "@/components/forms/submit-button";
import { SectionTabs } from "@/components/dashboard/section-tabs";
import { ORG_ROLE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { requireUser } from "@/lib/auth";
import { respondInvitationAction } from "@/lib/actions/organizations";
import type { FormAction } from "@/lib/actions/helpers";
import { getPendingInvitations } from "@/lib/queries/organizations";

const respond = respondInvitationAction as unknown as FormAction;

export default async function InvitationsPage() {
  const user = await requireUser("/dashboard/invitations");
  const invitations = await getPendingInvitations(user.authId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">组织邀请</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          接受邀请后会加入组织，组织创始人或管理员可以邀请你以组织身份参与项目。
        </p>
      </div>

      <SectionTabs
        ariaLabel="组织"
        tabs={[
          { href: "/dashboard/organizations", label: "我的组织", active: false },
          { href: "/dashboard/invitations", label: "收到的邀请", active: true },
        ]}
      />

      {invitations.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border-button-default bg-background-primary-default p-10 text-center">
          <p className="text-title-3-semibold text-text-primary">暂无待处理邀请</p>
          <p className="mt-2 text-body-2-regular text-text-tertiary">
            组织管理员在组织成员页按短名邀请你后，邀请会出现在这里。
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="rounded-3xl border border-border-button-default bg-background-primary-default p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-title-3-semibold text-text-primary">
                      {invitation.org?.name ?? "组织"}
                    </p>
                    <Chip variant="caption" color="blue">
                      {ORG_ROLE_LABELS[invitation.role]}
                    </Chip>
                  </div>
                  <p className="mt-1 text-caption-1-regular text-text-tertiary">
                    邀请人 @{invitation.inviter?.handle ?? "unknown"} · 发送于{" "}
                    {formatDateTime(invitation.created_at)} · 有效期至{" "}
                    {formatDateTime(invitation.expires_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <form action={respond}>
                    <input type="hidden" name="invitationId" value={invitation.id} />
                    <input type="hidden" name="decision" value="accept" />
                    <SubmitButton size="small">接受邀请</SubmitButton>
                  </form>
                  <form action={respond}>
                    <input type="hidden" name="invitationId" value={invitation.id} />
                    <input type="hidden" name="decision" value="decline" />
                    <SubmitButton size="small" variant="secondary">
                      拒绝
                    </SubmitButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
