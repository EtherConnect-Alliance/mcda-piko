#!/usr/bin/env node
/** Removes the temporary demo content and all @mcda.test accounts. */
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const databaseUrl = process.env.DATABASE_URL;
const PASSWORD = process.env.MCDA_TEST_PASSWORD || "McdaTest!2026";

if (!url || !key || !databaseUrl) {
  console.error("[cleanup] missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function main() {
  const db = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  await db.connect();

  try {
    const { data: auth } = await supabase.auth.signInWithPassword({
      email: "dev@mcda.test",
      password: PASSWORD,
    });

    if (auth?.user) {
      const { data: files } = await supabase.storage.from("media").list(auth.user.id, { limit: 1000 });
      if (files && files.length > 0) {
        await supabase.storage
          .from("media")
          .remove(files.map((file) => `${auth.user.id}/${file.name}`));
        console.log(`[cleanup] removed ${files.length} demo asset(s)`);
      }
    }

    await db.query("delete from public.posts where slug = 'mcda-roadmap' or slug like 'e2e-%'");
    await db.query(
      `delete from public.projects
       where short_id in ('piko-launcher','block-panel','resource-studio','server-kit','mod-sync')
          or short_id like 'e2e-%' or short_id like 'ui-check-%'`,
    );
    await db.query(
      "delete from public.organizations where slug = 'block-workshop' or slug like 'e2e-org-%'",
    );
    await db.query(
      `delete from public.developer_applications
       where user_id in (select id from auth.users where email like '%@mcda.test')`,
    );
    const deleted = await db.query("delete from auth.users where email like '%@mcda.test'");
    console.log(`[cleanup] removed ${deleted.rowCount ?? 0} test account(s) and demo content`);
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  console.error("[cleanup] failed:", error);
  process.exit(1);
});
