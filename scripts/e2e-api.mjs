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
const postSlug = `e2e-post-${suffix}`;

const db = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
let dbConnected = false; let demoOrgIdValue = null;
let createdOrgId = null;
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
}

async function cleanup() {
  try {
    if (!dbConnected) return;
    await db.query("delete from public.posts where slug like 'e2e-post-%' or slug = $1", [postSlug]);
    await db.query("delete from public.projects where short_id like 'e2e-%'");
    if (createdOrgId) await db.query("delete from public.organizations where id = $1", [createdOrgId]);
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
