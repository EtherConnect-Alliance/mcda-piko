#!/usr/bin/env node
/**
 * SQL / RLS contract checks against the live Supabase project.
 *
 *   node --env-file=.env.local scripts/e2e-api.mjs
 *
 * Requires `scripts/seed-test-users.mjs` and the demo organization
 * (`scripts/seed-demo.mjs`) for the invitation check. Every row created here
 * is removed in `finally`.
 */
import assert from "node:assert/strict";

import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const databaseUrl = process.env.DATABASE_URL;
const PASSWORD = process.env.MCDA_TEST_PASSWORD || "McdaTest!2026";

if (!url || !key || !databaseUrl) {
  console.error("[e2e-api] missing Supabase credentials");
  process.exit(1);
}

const makeClient = () =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function signIn(email) {
  const client = makeClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw new Error(`${email}: ${error.message}`);
  return { client, userId: data.user.id };
}

const suffix = Date.now().toString(36);
const projectShortId = `e2e-${suffix}`;
const hiddenShortId = `e2e-hidden-${suffix}`;
const orgSlug = `e2e-org-${suffix}`;
const claimOrgSlug = `e2e-claim-org-${suffix}`;
const claimProjectShortId = `e2e-claim-${suffix}`;
const boundProjectShortId = `e2e-bound-${suffix}`;
const postSlug = `e2e-post-${suffix}`;

const db = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
let dbConnected = false; let demoOrgIdValue = null;
let createdOrgId = null;
let createdClaimOrgId = null;
let devUserId = null;
let userId = null;

function projectPayload(ownerId, shortId, status = "normal") {
  return {
    short_id: shortId,
    name: `E2E 项目 ${suffix}`,
    short_name: "E2E",
    type_key: "utility",
    owner_user_id: ownerId,
    created_by: ownerId,
    readme: "这是一个用于验证 RLS 与状态触发器的临时项目，至少二十个字符。",
    open_source: "full",
    license: "MIT",
    website_url: "https://example.com",
    docs_url: "https://example.com/docs",
    copyright_text: "© 2026 E2E",
    privacy_url: "https://example.com/privacy",
    terms_url: "https://example.com/terms",
    status_key: status,
  };
}

function unclaimedProjectPayload(shortId, organizationId = null) {
  return {
    p_name: `E2E 待认领项目 ${suffix}`,
    p_short_name: "E2E",
    p_short_id: shortId,
    p_type_key: "utility",
    p_open_source: "full",
    p_license: "MIT",
    p_website_url: "https://example.com",
    p_docs_url: "https://example.com/docs",
    p_copyright_text: "© 2026 E2E",
    p_privacy_url: "https://example.com/privacy",
    p_terms_url: "https://example.com/terms",
    p_readme: "这是一个用于验证待认领流程与审核权限的临时项目，至少二十个字符。",
    p_icon_url: "https://example.com/icon.png",
    p_cover_url: "https://example.com/cover.png",
    p_promo_images: [],
    p_organization_id: organizationId,
    p_status_key: "normal",
  };
}

async function main() {
  await db.connect();
  dbConnected = true;

  const admin = await signIn("admin@mcda.test");
  const dev = await signIn("dev@mcda.test");
  const org = await signIn("org@mcda.test");
  const user = await signIn("user@mcda.test");
  devUserId = dev.userId;
  userId = user.userId;

  const { rows: demoOrg } = await db.query(
    "select id from public.organizations where slug = 'block-workshop'",
  );
  const demoOrgId = demoOrg[0]?.id ?? null;

  // 1. public project + status guard + anon visibility
  {
    const insert = await dev.client
      .from("projects")
      .insert(projectPayload(dev.userId, projectShortId))
      .select("id, sort_rank")
      .maybeSingle();
    assert.equal(insert.error, null, insert.error?.message);
    assert.equal(insert.data.sort_rank, 40);

    const ownerExcellent = await dev.client
      .from("projects")
      .update({ status_key: "excellent" })
      .eq("id", insert.data.id);
    assert.notEqual(ownerExcellent.error, null, "owner must not set excellent");

    const adminExcellent = await admin.client
      .from("projects")
      .update({ status_key: "excellent" })
      .eq("id", insert.data.id);
    assert.equal(adminExcellent.error, null, adminExcellent.error?.message);

    const anon = makeClient();
    const visible = await anon
      .from("projects")
      .select("short_id,status_key,sort_rank")
      .eq("id", insert.data.id)
      .maybeSingle();
    assert.equal(visible.data?.sort_rank, 60);
    console.log("ok  project RLS + status trigger");
  }

  // 2. hidden project is invisible to anonymous clients
  {
    const insert = await dev.client
      .from("projects")
      .insert(projectPayload(dev.userId, hiddenShortId, "hidden"))
      .select("id")
      .maybeSingle();
    assert.equal(insert.error, null, insert.error?.message);

    const anon = makeClient();
    const hidden = await anon
      .from("projects")
      .select("id")
      .eq("id", insert.data.id)
      .maybeSingle();
    assert.equal(hidden.data, null);
    console.log("ok  hidden project is not public");
  }

  // 3. developer verification RPC
  {
    const application = await user.client
      .from("developer_applications")
      .insert({
        user_id: user.userId,
        statement: "这是一个用于验证开发者审核 RPC 的临时申请，至少二十个字符。",
      })
      .select("id")
      .maybeSingle();
    assert.equal(application.error, null, application.error?.message);

    const review = await admin.client.rpc("review_developer_application", {
      p_application: application.data.id,
      p_approve: true,
      p_note: "E2E 审核",
    });
    assert.equal(review.error, null, review.error?.message);

    const promote = await dev.client
      .from("profiles")
      .select("role")
      .eq("id", user.userId)
      .maybeSingle();
    assert.equal(promote.data?.role, "developer");
    console.log("ok  developer application review");
  }

  // 4. organization create + review RPC
  {
    const created = await org.client.rpc("create_organization", {
      p_name: `E2E 组织 ${suffix}`,
      p_slug: orgSlug,
      p_short_name: "E2E",
      p_description: "用于验证组织创建与审核 RPC 的临时组织，至少二十个字符。",
      p_website_url: "https://example.com",
      p_contact: "e2e@example.com",
      p_icon_url: "",
      p_cover_url: "",
    });
    assert.equal(created.error, null, created.error?.message);
    createdOrgId = created.data;

    const review = await admin.client.rpc("review_organization", {
      p_org: createdOrgId,
      p_approve: true,
      p_note: "E2E 审核",
    });
    assert.equal(review.error, null, review.error?.message);

    const anon = makeClient();
    const publicOrg = await anon
      .from("organizations")
      .select("slug,status")
      .eq("id", createdOrgId)
      .maybeSingle();
    assert.equal(publicOrg.data?.status, "active");
    console.log("ok  organization create + review");
  }

  // 5. invitation accept RPC
  if (demoOrgId) {
    const invite = await org.client
      .from("organization_invitations")
      .insert({
        org_id: demoOrgId,
        inviter_id: org.userId,
        invitee_id: dev.userId,
        role: "member",
      })
      .select("id")
      .maybeSingle();
    assert.equal(invite.error, null, invite.error?.message);

    const accept = await dev.client.rpc("accept_organization_invitation", {
      p_invitation: invite.data.id,
    });
    assert.equal(accept.error, null, accept.error?.message);

    const member = await db.query(
      "select role from public.organization_members where org_id = $1 and user_id = $2",
      [demoOrgId, dev.userId],
    );
    assert.equal(member.rows[0]?.role, "member");
    console.log("ok  organization invitation accept");
  }

  // 6. blog writes are admin-only
  {
    const denied = await dev.client
      .from("posts")
      .insert({ slug: postSlug, title: "E2E 公告", content: "x".repeat(30), author_id: dev.userId });
    assert.notEqual(denied.error, null, "developers must not write posts");

    const created = await admin.client
      .from("posts")
      .insert({
        slug: postSlug,
        title: "E2E 公告",
        category: "announcement",
        excerpt: "临时公告",
        content: "这是一条用于验证公告权限的临时内容，至少二十个字符。",
        status: "published",
        author_id: admin.userId,
      })
      .select("id")
      .maybeSingle();
    assert.equal(created.error, null, created.error?.message);

    const anon = makeClient();
    const read = await anon.from("posts").select("slug").eq("slug", postSlug).maybeSingle();
    assert.equal(read.data?.slug, postSlug);
    console.log("ok  blog permissions");
  }

  // 7. storage upload + public read
  {
    const bytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const path = `${dev.userId}/e2e-${suffix}.png`;
    const upload = await dev.client.storage
      .from("media")
      .upload(path, bytes, { contentType: "image/png", upsert: true });
    assert.equal(upload.error, null, upload.error?.message);
    const publicUrl = dev.client.storage.from("media").getPublicUrl(path).data.publicUrl;
    const response = await fetch(publicUrl);
    assert.equal(response.status, 200);
    await dev.client.storage.from("media").remove([path]);
    console.log("ok  storage upload + public read");
  }

  // 8. unclaimed records are admin-created and publicly readable
  let claimProjectId = null;
  {
    const organizationArgs = {
      p_name: `E2E 待认领组织 ${suffix}`,
      p_slug: claimOrgSlug,
      p_short_name: "E2E",
      p_description: "这是一个用于验证待认领组织与审核流程的临时组织，至少二十个字符。",
      p_website_url: "https://example.com",
      p_contact: "claims@example.com",
      p_icon_url: "",
      p_cover_url: "",
    };
    const deniedOrganization = await dev.client.rpc("admin_create_unclaimed_organization", organizationArgs);
    assert.notEqual(deniedOrganization.error, null, "non-admin must not create an unclaimed organization");
    const deniedProject = await dev.client.rpc(
      "admin_create_unclaimed_project",
      unclaimedProjectPayload(claimProjectShortId),
    );
    assert.notEqual(deniedProject.error, null, "non-admin must not create an unclaimed project");

    const organization = await admin.client.rpc("admin_create_unclaimed_organization", organizationArgs);
    assert.equal(organization.error, null, organization.error?.message);
    createdClaimOrgId = organization.data;

    const project = await admin.client.rpc(
      "admin_create_unclaimed_project",
      unclaimedProjectPayload(claimProjectShortId),
    );
    assert.equal(project.error, null, project.error?.message);
    claimProjectId = project.data;

    const boundProject = await admin.client.rpc(
      "admin_create_unclaimed_project",
      unclaimedProjectPayload(boundProjectShortId, createdClaimOrgId),
    );
    assert.equal(boundProject.error, null, boundProject.error?.message);
    const boundRow = await admin.client
      .from("projects")
      .select("claimable,owner_organization_id")
      .eq("id", boundProject.data)
      .maybeSingle();
    assert.equal(boundRow.data?.claimable, false);
    assert.equal(boundRow.data?.owner_organization_id, createdClaimOrgId);

    const anon = makeClient();
    const publicOrganization = await anon
      .from("organizations")
      .select("id,claimable,founder_id")
      .eq("id", createdClaimOrgId)
      .maybeSingle();
    assert.equal(publicOrganization.data?.claimable, true);
    assert.equal(publicOrganization.data?.founder_id, null);
    const publicProject = await anon
      .from("projects")
      .select("id,claimable,owner_user_id")
      .eq("id", claimProjectId)
      .maybeSingle();
    assert.equal(publicProject.data?.claimable, true);
    assert.equal(publicProject.data?.owner_user_id, null);
    console.log("ok  unclaimed creation + public visibility");
  }

  // 9. claim RLS, duplicate prevention, competing reviews and atomic ownership
  {
    const claimInput = {
      p_target_type: "project",
      p_target: claimProjectId,
      p_proof: "我是该项目的主要维护者，可以提供仓库提交记录、发布记录和官方网站验证。",
      p_github_url: "https://github.com/example-user",
    };
    const anonymousClaim = await makeClient().rpc("submit_claim_application", claimInput);
    assert.notEqual(anonymousClaim.error, null, "anonymous users must not submit claims");

    const directClaim = await user.client.from("claim_applications").insert({
      target_type: "project",
      project_id: claimProjectId,
      applicant_id: user.userId,
      proof: claimInput.p_proof,
      github_url: claimInput.p_github_url,
    });
    assert.notEqual(directClaim.error, null, "claim writes must use the audited RPC");

    const firstClaim = await user.client.rpc("submit_claim_application", claimInput);
    assert.equal(firstClaim.error, null, firstClaim.error?.message);
    const duplicateClaim = await user.client.rpc("submit_claim_application", claimInput);
    assert.equal(duplicateClaim.error?.code, "23505");

    const competingClaim = await dev.client.rpc("submit_claim_application", claimInput);
    assert.equal(competingClaim.error, null, competingClaim.error?.message);

    const firstRow = await user.client
      .from("claim_applications")
      .select("id,applicant_id")
      .eq("id", firstClaim.data)
      .maybeSingle();
    const competingRow = await dev.client
      .from("claim_applications")
      .select("id,applicant_id")
      .eq("id", competingClaim.data)
      .maybeSingle();
    assert.equal(firstRow.data?.applicant_id, user.userId);
    assert.equal(competingRow.data?.applicant_id, dev.userId);
    const privateRow = await dev.client
      .from("claim_applications")
      .select("id")
      .eq("id", firstClaim.data)
      .maybeSingle();
    assert.equal(privateRow.data, null, "applicants must not read each other's claims");

    const deniedReview = await dev.client.rpc("review_claim_application", {
      p_application: firstClaim.data,
      p_approve: true,
      p_note: "越权审核",
    });
    assert.notEqual(deniedReview.error, null);

    const ownershipUpdate = await dev.client
      .from("projects")
      .update({ owner_user_id: dev.userId })
      .eq("id", claimProjectId)
      .select("id")
      .maybeSingle();
    assert.equal(ownershipUpdate.data, null, "applicant must not directly assign ownership");

    const decisions = await Promise.all([
      admin.client.rpc("review_claim_application", {
        p_application: firstClaim.data,
        p_approve: true,
        p_note: "核验通过",
      }),
      admin.client.rpc("review_claim_application", {
        p_application: competingClaim.data,
        p_approve: true,
        p_note: "核验通过",
      }),
    ]);
    assert.equal(
      decisions.filter((result) => !result.error).length,
      1,
      "only one competing application may be approved",
    );

    const reviewedClaims = await admin.client
      .from("claim_applications")
      .select("id,applicant_id,status")
      .in("id", [firstClaim.data, competingClaim.data]);
    assert.equal(reviewedClaims.error, null, reviewedClaims.error?.message);
    const approved = reviewedClaims.data.find((claim) => claim.status === "approved");
    const rejected = reviewedClaims.data.find((claim) => claim.status === "rejected");
    assert.ok(approved, "one claim should be approved");
    assert.ok(rejected, "the competing claim should be rejected");

    const claimedProject = await db.query(
      "select owner_user_id, claimable from public.projects where id = $1",
      [claimProjectId],
    );
    assert.equal(claimedProject.rows[0]?.owner_user_id, approved.applicant_id);
    assert.equal(claimedProject.rows[0]?.claimable, false);

    const repeatedReview = await admin.client.rpc("review_claim_application", {
      p_application: approved.id,
      p_approve: true,
      p_note: "重复审核",
    });
    assert.notEqual(repeatedReview.error, null, "reviewed claims are immutable");

    const winner = approved.applicant_id === user.userId ? user : dev;
    const manageable = await winner.client
      .from("projects")
      .update({ status_note: "claim ownership verified" })
      .eq("id", claimProjectId)
      .select("id")
      .maybeSingle();
    assert.equal(manageable.error, null, manageable.error?.message);
    assert.equal(manageable.data?.id, claimProjectId);
    console.log("ok  claim RLS + competing review + project ownership");
  }

  // 10. rejected organization claims can be resubmitted; approval creates founder
  {
    const organizationClaim = {
      p_target_type: "organization",
      p_target: createdClaimOrgId,
      p_proof: "我是该组织的创始成员，可以提供组织仓库、官方网站与成员关系证明。",
      p_github_url: "https://github.com/example-org-admin",
    };
    const rejectedClaim = await dev.client.rpc("submit_claim_application", organizationClaim);
    assert.equal(rejectedClaim.error, null, rejectedClaim.error?.message);
    const rejection = await admin.client.rpc("review_claim_application", {
      p_application: rejectedClaim.data,
      p_approve: false,
      p_note: "请补充更完整的证明。",
    });
    assert.equal(rejection.error, null, rejection.error?.message);

    const approvedClaim = await dev.client.rpc("submit_claim_application", organizationClaim);
    assert.equal(approvedClaim.error, null, approvedClaim.error?.message);
    assert.notEqual(approvedClaim.data, rejectedClaim.data);
    const approval = await admin.client.rpc("review_claim_application", {
      p_application: approvedClaim.data,
      p_approve: true,
      p_note: "补充材料核验通过。",
    });
    assert.equal(approval.error, null, approval.error?.message);

    const organization = await db.query(
      "select founder_id, claimable from public.organizations where id = $1",
      [createdClaimOrgId],
    );
    assert.equal(organization.rows[0]?.founder_id, dev.userId);
    assert.equal(organization.rows[0]?.claimable, false);
    const founders = await db.query(
      "select count(*)::int as count from public.organization_members where org_id = $1 and role = 'founder'",
      [createdClaimOrgId],
    );
    assert.equal(founders.rows[0]?.count, 1);

    const boundProject = await dev.client
      .from("projects")
      .update({ status_note: "organization claim ownership verified" })
      .eq("short_id", boundProjectShortId)
      .select("id,owner_organization_id,claimable")
      .maybeSingle();
    assert.equal(boundProject.error, null, boundProject.error?.message);
    assert.equal(boundProject.data?.owner_organization_id, createdClaimOrgId);
    assert.equal(boundProject.data?.claimable, false);
    console.log("ok  organization claim resubmission + founder membership");
  }

  // 11. owner delete + review status guard
  {
    const ownerChange = await dev.client
      .from("projects")
      .update({ review_status: "certified" })
      .eq("short_id", projectShortId)
      .select("id")
      .maybeSingle();
    assert.equal(ownerChange.data, null, "owner must not change review status");

    const adminReview = await admin.client
      .from("projects")
      .update({ review_status: "certified", reviewed_at: new Date().toISOString() })
      .eq("short_id", projectShortId)
      .select("review_status")
      .maybeSingle();
    assert.equal(adminReview.error, null, adminReview.error?.message);
    assert.equal(adminReview.data?.review_status, "certified");

    const deleteShortId = `e2e-delete-${suffix}`;
    const deleteInsert = await dev.client
      .from("projects")
      .insert(projectPayload(dev.userId, deleteShortId))
      .select("id")
      .maybeSingle();
    assert.equal(deleteInsert.error, null, deleteInsert.error?.message);

    const deniedDelete = await user.client
      .from("projects")
      .delete()
      .eq("id", deleteInsert.data.id)
      .select("id")
      .maybeSingle();
    assert.equal(deniedDelete.data, null, "only the project owner or an admin may delete");

    const ownerDelete = await dev.client
      .from("projects")
      .delete()
      .eq("id", deleteInsert.data.id)
      .select("id")
      .maybeSingle();
    assert.equal(ownerDelete.error, null, ownerDelete.error?.message);
    assert.equal(ownerDelete.data?.id, deleteInsert.data.id);
    console.log("ok  owner delete + review status guard");
  }

  // 12. awards visibility and write permissions
  {
    const awardName = `E2E 评优 ${suffix}`;
    const awardInsert = await admin.client
      .from("awards")
      .insert({
        name: awardName,
        type: "internal",
        status: "announced",
        voting_enabled: true,
        award_names: ["E2E 奖项"],
        created_by: admin.userId,
      })
      .select("id")
      .maybeSingle();
    assert.equal(awardInsert.error, null, awardInsert.error?.message);

    const anon = makeClient();
    const publicAward = await anon
      .from("awards")
      .select("id,name,status")
      .eq("id", awardInsert.data.id)
      .maybeSingle();
    assert.equal(publicAward.error, null, publicAward.error?.message);
    assert.equal(publicAward.data?.name, awardName);

    const devAward = await dev.client
      .from("awards")
      .insert({ name: `${awardName} dev`, type: "internal", status: "announced", award_names: ["x"] })
      .select("id")
      .maybeSingle();
    assert.notEqual(devAward.error, null, "non-admin must not create awards");

    const hidden = await admin.client
      .from("awards")
      .update({ status: "hidden" })
      .eq("id", awardInsert.data.id);
    assert.equal(hidden.error, null, hidden.error?.message);
    const hiddenAward = await anon
      .from("awards")
      .select("id")
      .eq("id", awardInsert.data.id)
      .maybeSingle();
    assert.equal(hiddenAward.data, null, "hidden awards are not public");
    console.log("ok  awards RLS + public visibility");
  }

  // 13. dashboard announcement flag
  {
    const dashboardPost = await admin.client
      .from("posts")
      .update({ show_on_dashboard: true })
      .eq("slug", postSlug)
      .select("slug,show_on_dashboard")
      .maybeSingle();
    assert.equal(dashboardPost.error, null, dashboardPost.error?.message);
    assert.equal(dashboardPost.data?.show_on_dashboard, true);

    const anon = makeClient();
    const publicPost = await anon
      .from("posts")
      .select("show_on_dashboard")
      .eq("slug", postSlug)
      .maybeSingle();
    assert.equal(publicPost.data?.show_on_dashboard, true);
    console.log("ok  dashboard announcement flag");
  }

  // 14. collaborators can manage but not delete or transfer; owner transfer works
  {
    const maintainerShortId = `e2e-maint-${suffix}`;
    const created = await dev.client
      .from("projects")
      .insert(projectPayload(dev.userId, maintainerShortId))
      .select("id")
      .maybeSingle();
    assert.equal(created.error, null, created.error?.message);

    const added = await dev.client.rpc("add_project_maintainer", {
      p_project: created.data.id,
      p_handle: "org",
    });
    assert.equal(added.error, null, added.error?.message);

    const collaboratorEdit = await org.client
      .from("projects")
      .update({ status_note: "collaborator edit" })
      .eq("id", created.data.id)
      .select("id")
      .maybeSingle();
    assert.equal(collaboratorEdit.error, null, collaboratorEdit.error?.message);
    assert.equal(collaboratorEdit.data?.id, created.data.id);

    const collaboratorDelete = await org.client
      .from("projects")
      .delete()
      .eq("id", created.data.id)
      .select("id")
      .maybeSingle();
    assert.equal(collaboratorDelete.data, null, "collaborators must not delete");

    const collaboratorTransfer = await org.client.rpc("transfer_project_ownership", {
      p_project: created.data.id,
      p_target_type: "user",
      p_organization: null,
      p_handle: "org",
    });
    assert.notEqual(collaboratorTransfer.error, null, "collaborators must not transfer");

    const toOrganization = await admin.client.rpc("transfer_project_ownership", {
      p_project: created.data.id,
      p_target_type: "organization",
      p_organization: createdClaimOrgId,
      p_handle: null,
    });
    assert.equal(toOrganization.error, null, toOrganization.error?.message);

    const toUser = await admin.client.rpc("transfer_project_ownership", {
      p_project: created.data.id,
      p_target_type: "user",
      p_organization: null,
      p_handle: "dev",
    });
    assert.equal(toUser.error, null, toUser.error?.message);

    const transferred = await db.query(
      "select owner_user_id, owner_organization_id from public.projects where id = $1",
      [created.data.id],
    );
    assert.equal(transferred.rows[0]?.owner_user_id, dev.userId);
    assert.equal(transferred.rows[0]?.owner_organization_id, null);
    console.log("ok  maintainers + project ownership transfer");
  }
}

async function cleanup() {
  try {
    if (!dbConnected) return;
    await db.query("delete from public.awards where name like 'E2E 评优 %'");
    await db.query("delete from public.posts where slug like 'e2e-post-%' or slug = $1", [postSlug]);
    await db.query("delete from public.projects where short_id like 'e2e-%'");
    if (createdOrgId) await db.query("delete from public.organizations where id = $1", [createdOrgId]);
    if (createdClaimOrgId) await db.query("delete from public.organizations where id = $1", [createdClaimOrgId]);
    if (demoOrgIdValue && devUserId) {
      await db.query(
        "delete from public.organization_members where org_id = $1 and user_id = $2",
        [demoOrgIdValue, devUserId],
      );
    }
    if (userId) {
      await db.query("delete from public.developer_applications where user_id = $1", [userId]);
      await db.query("update public.profiles set role = 'user' where id = $1", [userId]);
    }
    await db.query("delete from storage.objects where bucket_id = 'media' and name like '%/e2e-%'");
  } catch (error) {
    console.warn("[e2e-api] cleanup warning:", error.message);
  }
}

main()
  .then(async () => {
    const { rows } = await db.query(
      "select id from public.organizations where slug = 'block-workshop'",
    );
    demoOrgIdValue = rows[0]?.id ?? null;
    console.log("[e2e-api] all checks passed");
  })
  .catch((error) => {
    console.error("[e2e-api] failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cleanup();
    await db.end().catch(() => {});
  });
