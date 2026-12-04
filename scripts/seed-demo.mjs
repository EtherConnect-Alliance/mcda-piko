#!/usr/bin/env node
/** Temporary demo content for screenshots and manual review. */
import { deflateSync } from "node:zlib";

import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const databaseUrl = process.env.DATABASE_URL;
const PASSWORD = process.env.MCDA_TEST_PASSWORD || "McdaTest!2026";

if (!url || !key || !databaseUrl) {
  console.error("[demo] missing Supabase credentials");
  process.exit(1);
}

function crc32(buffer) {
  let crc = -1;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const name = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function png(width, height, paint) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * 3 + 1);
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = paint(x, y);
      raw[row + 1 + x * 3] = r;
      raw[row + 2 + x * 3] = g;
      raw[row + 3 + x * 3] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const COLORS = [
  [61, 111, 66],
  [34, 120, 84],
  [74, 144, 89],
  [36, 92, 66],
  [95, 140, 74],
];

function icon(seed) {
  const base = COLORS[seed % COLORS.length];
  return png(256, 256, (x, y) => {
    const on = (Math.floor(x / 32) + Math.floor(y / 32) + seed) % 3 !== 0;
    const f = (x + y) / 512 + (on ? 0.85 : 0.5);
    return base.map((value) => Math.min(255, Math.round(value * f)));
  });
}

function cover(seed) {
  const base = COLORS[seed % COLORS.length];
  return png(1200, 400, (x, y) => {
    const grid = x % 60 < 2 || y % 60 < 2 ? 0.75 : 1;
    const f = (0.55 + (x / 1200) * 0.5) * grid;
    return base.map((value) => Math.round(value * f));
  });
}

const PROJECTS = [
  {
    id: "piko-launcher",
    name: "Piko Launcher",
    short: "Piko",
    type: "game-launcher",
    open: "full",
    license: "MIT",
    owner: "user",
    status: "normal",
    readme: `# Piko Launcher

一个轻量的《Minecraft》Java 版第三方启动器，关注版本隔离与资源包管理的可移植性。

## 特性

- 多版本隔离：每个实例独立目录，整合包互不污染
- 资源包扫描：遵循 MCDA-LAUNCH-001 草案的路径与优先级约定
- 离线与在线账号切换，登录状态本地加密保存

> 本项目不附带游戏本体，请使用你自己的正版账号与游戏文件。`,
  },
  {
    id: "block-panel",
    name: "方块服管面板",
    short: "方块面板",
    type: "panel",
    open: "partial",
    license: "AGPL-3.0",
    owner: "org",
    status: "recommended",
    readme: `# 方块服管面板

面向中小型 Java 版私有服务器的 Web 管理面板，提供控制台、文件管理、定时备份与玩家统计。

- 前端与后端分离，面板可以部署在独立机器上
- 只读取基础服务器描述，不接管服务端核心
- 备份默认本地保留 7 天，可接入兼容 S3 的存储

> 面板不分发服务端核心；服务端软件的使用请遵守其各自的许可。`,
  },
  {
    id: "resource-studio",
    name: "材质工坊",
    short: "材质工坊",
    type: "resource-pack",
    open: "full",
    license: "CC-BY-4.0",
    owner: "user",
    status: "normal",
    readme: `# 材质工坊

一套面向低配设备的 16x 材质与界面整合，强调清晰度与一致性。

- 方块与物品材质
- 界面与 HUD 元素
- 可选的字体包与加载画面

将目录放入资源包文件夹，或在支持 MCDA-RESOURCE-004 的工具中直接导入。`,
  },
  {
    id: "server-kit",
    name: "开服工具箱",
    short: "开服工具",
    type: "server-launcher",
    open: "full",
    license: "Apache-2.0",
    owner: "org",
    status: "excellent",
    readme: `# 开服工具箱

一条命令完成服务端核心下载、Java 版本检查、目录初始化与首启参数生成。

工具只下载你所选服务端核心的官方发布文件，不内置任何游戏本体。

~~~bash
npx mcda-server-kit init
npx mcda-server-kit start
~~~`,
  },
  {
    id: "mod-sync",
    name: "模组同步器",
    short: "同步器",
    type: "component",
    open: "full",
    license: "MIT",
    owner: "user",
    status: "normal",
    readme: `# 模组同步器

根据整合包清单把依赖同步到客户端实例。

- 支持 SHA-256 校验
- 可配置并发与镜像源
- 失败文件会列出原因，不会静默跳过`,
  },
];

async function main() {
  const client = new pg.Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error } = await supabase.auth.signInWithPassword({
    email: "dev@mcda.test",
    password: PASSWORD,
  });
  if (error || !auth.user) throw new Error(error?.message ?? "dev login failed");
  const devId = auth.user.id;

  const { rows: users } = await client.query(
    "select id, email from auth.users where email in ('dev@mcda.test','org@mcda.test','admin@mcda.test')",
  );
  const byEmail = new Map(users.map((user) => [user.email, user.id]));
  const orgUserId = byEmail.get("org@mcda.test");
  const adminId = byEmail.get("admin@mcda.test");
  if (!orgUserId || !adminId) throw new Error("run seed-test-users.mjs first");

  const assets = [];
  for (let index = 0; index < PROJECTS.length; index += 1) {
    const iconPath = `${devId}/demo-${index + 1}-icon.png`;
    const coverPath = `${devId}/demo-${index + 1}-cover.png`;
    for (const [path, bytes] of [
      [iconPath, icon(index + 1)],
      [coverPath, cover(index + 1)],
    ]) {
      const { error: uploadError } = await supabase.storage
        .from("media")
        .upload(path, bytes, { contentType: "image/png", upsert: true });
      if (uploadError) throw new Error(uploadError.message);
    }
    assets.push({
      icon: supabase.storage.from("media").getPublicUrl(iconPath).data.publicUrl,
      cover: supabase.storage.from("media").getPublicUrl(coverPath).data.publicUrl,
    });
  }

  await client.query("begin");
  await client.query(
    `insert into public.organizations
       (slug, name, short_name, icon_url, cover_url, description, website_url, contact, status, founder_id)
     values ('block-workshop','方块工坊','方块',$1,$2,$3,'https://example.com/block-workshop','hello@example.com','active',$4)
     on conflict do nothing`,
    [
      assets[1].icon,
      assets[1].cover,
      "由几位服主与工具作者组成的协作组织，关注私有服务器工具链、面板与开服自动化。",
      orgUserId,
    ],
  );
  const { rows: orgRows } = await client.query(
    "select id from public.organizations where slug = 'block-workshop'",
  );
  const orgId = orgRows[0].id;
  await client.query(
    `insert into public.organization_members (org_id, user_id, role)
     values ($1,$2,'founder') on conflict (org_id, user_id) do nothing`,
    [orgId, orgUserId],
  );

  for (let index = 0; index < PROJECTS.length; index += 1) {
    const project = PROJECTS[index];
    const asset = assets[index];
    const base = `https://example.com/${project.id}`;
    await client.query(
      `insert into public.projects (
         short_id,name,short_name,type_key,owner_user_id,owner_organization_id,
         created_by,icon_url,cover_url,readme,open_source,license,
         website_url,docs_url,copyright_text,privacy_url,terms_url,status_key,
         primary_owner_user_id,review_status
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       on conflict do nothing`,
      [
        project.id,
        project.name,
        project.short,
        project.type,
        project.owner === "user" ? devId : null,
        project.owner === "org" ? orgId : null,
        project.owner === "user" ? devId : orgUserId,
        asset.icon,
        asset.cover,
        project.readme,
        project.open,
        project.license,
        base,
        `${base}/docs`,
        `© 2026 ${project.name}`,
        `${base}/privacy`,
        `${base}/terms`,
        project.status,
        project.owner === "user" ? devId : orgUserId,
        "verified",
      ],
    );
  }

  await client.query(
    `insert into public.posts (slug,title,category,excerpt,content,status,pinned,show_on_dashboard,author_id)
     values ($1,$2,'announcement',$3,$4,'published',true,true,$5)
     on conflict do nothing`,
    [
      "mcda-roadmap",
      "MCDA 筹备进展：联盟入驻开放",
      "开发者认证、项目展示与组织入驻已经开放，欢迎加入联盟。",
      `# MCDA 筹备进展

我们正在筹备**Minecraft中国开发者联盟（MCDA）**，并逐步开放联盟功能。

## 当前进展

- 开放开发者认证与项目展示
- 建立组织、邀请与审核流程
- 启动第一批成员与项目入驻

欢迎开发者加入联盟，发布作品、创建组织，并参与后续的联盟活动与年度评优。`,
      adminId,
    ],
  );

  await client.query("commit");
  await client.end();
  console.log("[demo] seeded projects, organization and announcement");
}

main().catch((error) => {
  console.error("[demo] failed:", error);
  process.exit(1);
});
