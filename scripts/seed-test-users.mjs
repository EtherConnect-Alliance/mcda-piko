#!/usr/bin/env node
/**
 * Creates confirmed test accounts for local end-to-end verification.
 *
 *   node --env-file=.env.local scripts/seed-test-users.mjs
 *
 * Accounts use the @mcda.test domain and are removed by
 * `node --env-file=.env.local scripts/db.mjs cleanup-e2e`.
 */
import pg from "pg";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const databaseUrl = process.env.DATABASE_URL;

if (!url || !key || !databaseUrl) {
  console.error("[seed] NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and DATABASE_URL are required");
  process.exit(1);
}

const PASSWORD = process.env.MCDA_TEST_PASSWORD || "McdaTest!2026";
const USERS = [
  { email: "admin@mcda.test", role: "admin", name: "测试管理员" },
  { email: "dev@mcda.test", role: "developer", name: "测试开发者" },
  { email: "org@mcda.test", role: "developer", name: "测试组织创始人" },
  { email: "user@mcda.test", role: "user", name: "测试用户" },
];

async function main() {
  const client = new pg.Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  try {
    for (const user of USERS) {
      // Inserting directly avoids Supabase's signup email validation and SMTP
      // rate limits; the auth.users trigger creates the matching profile.
      await client.query(
        `insert into auth.users (
           instance_id, id, aud, role, email, encrypted_password,
           email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
           created_at, updated_at, confirmation_token, recovery_token,
           email_change_token_new, email_change, is_sso_user, is_anonymous
         ) values (
           '00000000-0000-0000-0000-000000000000', gen_random_uuid(),
           'authenticated', 'authenticated', $1,
           extensions.crypt($2, extensions.gen_salt('bf')),
           now(),
           '{"provider":"email","providers":["email"]}'::jsonb,
           jsonb_build_object('display_name', $3::text),
           now(), now(), '', '', '', '', false, false
         )
         on conflict do nothing`,
        [user.email, PASSWORD, user.name],
      );

      await client.query(
        `update public.profiles p
         set role = $2, status = 'active', display_name = $3
         from auth.users u
         where u.email = $1 and p.id = u.id`,
        [user.email, user.role, user.name],
      );
    }

    const { rows } = await client.query(
      `select u.email, p.handle, p.display_name, p.role
       from auth.users u join public.profiles p on p.id = u.id
       where u.email like '%@mcda.test' order by u.email`,
    );
    console.log(`[seed] password for all test accounts: ${PASSWORD}`);
    console.table(rows);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("[seed] failed:", error);
  process.exit(1);
});
