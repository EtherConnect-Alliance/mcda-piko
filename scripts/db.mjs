#!/usr/bin/env node
/**
 * Local-only database tooling.
 *
 *   node --env-file=.env.local scripts/db.mjs migrate
 *   node --env-file=.env.local scripts/db.mjs status
 *   node --env-file=.env.local scripts/db.mjs bootstrap-admin
 *   node --env-file=.env.local scripts/db.mjs grant-admin --email you@example.com
 *   node --env-file=.env.local scripts/db.mjs confirm-user --email you@example.com
 *   node --env-file=.env.local scripts/db.mjs cleanup-e2e
 *
 * DATABASE_URL is the Supabase Session pooler URI. It is never used by the
 * deployed application.
 */
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "supabase", "migrations");

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`[db] ${name} is missing. Add it to .env.local (local scripts only).`);
    process.exit(1);
  }
  return value;
}

function arg(name, fallback = "") {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] ?? fallback : fallback;
}

async function connect() {
  const client = new pg.Client({
    connectionString: requireEnv("DATABASE_URL"),
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  return client;
}

async function ensureMigrationsTable(client) {
  await client.query(`
    create table if not exists public.schema_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    )
  `);
}

async function migrate() {
  const client = await connect();
  try {
    await ensureMigrationsTable(client);
    const files = (await readdir(migrationsDir))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const { rowCount } = await client.query(
        "select 1 from public.schema_migrations where filename = $1",
        [file],
      );
      if (rowCount) {
        console.log(`[db] skip ${file}`);
        continue;
      }

      const sql = await readFile(path.join(migrationsDir, file), "utf8");
      console.log(`[db] apply ${file}`);
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query(
          "insert into public.schema_migrations (filename) values ($1)",
          [file],
        );
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
    await client.query("notify pgrst, 'reload schema'");
    console.log("[db] migrations up to date");
  } finally {
    await client.end();
  }
}

async function status() {
  const client = await connect();
  try {
    await ensureMigrationsTable(client);
    const files = (await readdir(migrationsDir))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    const { rows } = await client.query(
      "select filename, applied_at from public.schema_migrations order by filename",
    );
    const applied = new Map(rows.map((row) => [row.filename, row.applied_at]));
    for (const file of files) {
      console.log(applied.has(file) ? `applied  ${file}` : `pending  ${file}`);
    }
  } finally {
    await client.end();
  }
}

async function findUser(client, email) {
  const { rows } = await client.query(
    "select id from auth.users where lower(email) = lower($1) limit 1",
    [email],
  );
  return rows[0] ?? null;
}

async function confirmUser(client, email) {
  await client.query(
    `update auth.users
       set email_confirmed_at = coalesce(email_confirmed_at, now())
     where lower(email) = lower($1)`,
    [email],
  );
}

async function grantAdmin(email) {
  const client = await connect();
  try {
    await confirmUser(client, email);
    const user = await findUser(client, email);
    if (!user) {
      console.error(`[db] no auth user with email ${email}. Register first, then re-run.`);
      process.exit(1);
    }
    await client.query(
      "update public.profiles set role = 'admin', status = 'active' where id = $1",
      [user.id],
    );
    console.log(`[db] ${email} is now an active administrator`);
  } finally {
    await client.end();
  }
}

async function signUp(email, password) {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL").replace(/\/+$/, "");
  const key = requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  const response = await fetch(`${url}/auth/v1/signup`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
      data: { display_name: email.split("@")[0] },
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = JSON.stringify(body);
    // A rate-limited confirmation email still creates the account; the SQL
    // steps below confirm it and promote the profile.
    if (/already registered|already exists|over_email_send_rate_limit|email rate limit/i.test(message)) {
      return;
    }
    throw new Error(`signup failed (${response.status}): ${message}`);
  }
}

async function bootstrapAdmin() {
  const email = process.env.MCDA_ADMIN_EMAIL || arg("email");
  const password = process.env.MCDA_ADMIN_PASSWORD || arg("password");
  if (!email || !password) {
    console.error(
      "[db] set MCDA_ADMIN_EMAIL / MCDA_ADMIN_PASSWORD in .env.local (or pass --email/--password)",
    );
    process.exit(1);
  }
  await signUp(email, password);
  await grantAdmin(email);
  console.log("[db] bootstrap complete — sign in with the bootstrap password, then change it");
}

async function cleanupE2e() {
  const client = await connect();
  try {
    const { rowCount } = await client.query(
      "delete from auth.users where email like '%@mcda.test'",
    );
    console.log(`[db] removed ${rowCount ?? 0} test account(s)`);
  } finally {
    await client.end();
  }
}

const command = process.argv[2];

try {
  switch (command) {
    case "migrate":
      await migrate();
      break;
    case "status":
      await status();
      break;
    case "bootstrap-admin":
      await bootstrapAdmin();
      break;
    case "grant-admin":
      await grantAdmin(arg("email"));
      break;
    case "confirm-user": {
      const client = await connect();
      try {
        await confirmUser(client, arg("email"));
        console.log(`[db] confirmed ${arg("email")}`);
      } finally {
        await client.end();
      }
      break;
    }
    case "cleanup-e2e":
      await cleanupE2e();
      break;
    default:
      console.log(
        "usage: node --env-file=.env.local scripts/db.mjs <migrate|status|bootstrap-admin|grant-admin|confirm-user|cleanup-e2e>",
      );
  }
} catch (error) {
  console.error("[db] failed:", error);
  process.exit(1);
}
