# MCDA · Minecraft中国开发者联盟

官网 + 成员服务平台：公开站点、Supabase Auth 账号体系、开发者控制台、系统管理后台，以及一套只读的公开 API。

联盟由开发者与组织联合发起；站点负责项目展示、组织与成员目录、评优与审核。所有项目均由成员独立开发与运营。

## 技术栈

- Next.js 16（App Router、Proxy、Server Actions）+ React 19
- BoardUI（Tailwind CSS v4、语义 token、源码自有组件）
- Supabase（Auth + Postgres + Storage），权限由 RLS + 触发器兜底
- 公开 API v1：匿名只读、CORS、分页、ETag、限流、OpenAPI 3.1
- 部署目标：Vercel（运行时只需要 publishable key）

## 快速开始

```bash
pnpm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
# 填写 .env.local 中的 Supabase 变量与 DATABASE_URL
pnpm db:migrate              # 建表 + RLS + Storage 桶 + 种子数据
pnpm admin:bootstrap         # 创建一个已确认的管理员（需要 MCDA_ADMIN_*）
pnpm dev                     # http://localhost:3000
```

### `.env.local`

| 变量 | 用途 | 是否部署到 Vercel |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目 URL | 是 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase 公开键 | 是 |
| `NEXT_PUBLIC_SITE_URL` | 站点规范 URL（metadata / API 文档 / 回调） | 是 |
| `DATABASE_URL` | Supabase Session pooler URI，仅本地脚本用于建表与测试 | **否** |
| `MCDA_ADMIN_EMAIL` / `MCDA_ADMIN_PASSWORD` | `admin:bootstrap` 使用 | 否 |
| `MCDA_API_RATE_LIMIT` | 公开 API 每分钟限流，默认 120 | 可选 |
| `NEXT_PUBLIC_GEETEST_CAPTCHA_ID` | 极验行为验证 4.0 的 captcha_id（公开） | 是（生产必填） |
| `GEETEST_CAPTCHA_KEY` | 极验行为验证 4.0 的服务端私钥，只放服务端 | 是（生产必填） |

> `DATABASE_URL` 含数据库密码，只放在本机。应用运行时从不读取它。

### Vercel 部署

- 导入仓库时将根目录设为仓库根目录；Vercel 会自动识别 Next.js App Router，入口为 `/`，构建输出使用默认设置。
- 在 Project Settings → Domains 添加 `www.mcda.cn`，并按 Vercel 显示的 DNS 记录完成域名验证。
- Production 环境变量设置 `NEXT_PUBLIC_SITE_URL=https://www.mcda.cn`、`NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`。不要将 `DATABASE_URL` 或管理员引导凭据添加到 Vercel。
- 未配置 `NEXT_PUBLIC_SITE_URL` 时，生产环境默认规范地址为 `https://www.mcda.cn`，Preview 使用 Vercel 当前部署地址，本地开发使用 `http://localhost:3000`。

## Supabase 配置

1. **数据库**：Project Settings → Database → Connection string → **Session pooler**，填入 `DATABASE_URL`，执行 `pnpm db:migrate`。
2. **Auth → URL Configuration**：
   - Site URL：`https://<你的域名>`
   - Redirect URLs：`https://<你的域名>/auth/callback`、`http://localhost:3000/auth/callback`
3. **邮箱确认保持开启**时必须配置 **Custom SMTP**（Resend / Brevo 等）。Supabase 默认 SMTP 频率极低，真实用户会收不到确认邮件。
4. **Storage**：迁移会自动创建公共桶 `media` 与上传策略；上传路径为 `media/{userId}/{uuid}.{ext}`。
5. **管理员**：
   - 已有账号：`pnpm admin:grant --email you@example.com`（会同时确认邮箱）。
   - 全新账号：在 `.env.local` 填 `MCDA_ADMIN_EMAIL` / `MCDA_ADMIN_PASSWORD`，运行 `pnpm admin:bootstrap`。
   - 登录后请立即在「我的资料」修改密码。

## 角色与流程

| 角色 | 能力 |
| --- | --- |
| 用户（未认证） | 浏览、编辑资料、申请开发者认证 |
| 开发者 | 发布个人项目、申请创建组织、参与联盟活动与评优；被邀请后可作为项目协作者 |
| 系统管理员 | 审核开发者/组织、设置推荐/优秀/屏蔽、发布公告、维护分类与状态、站点设置、创建评优 |

- 项目拥有者：个人或组织二选一。个人项目由该开发者拥有；组织项目由该组织拥有，组织创始人/管理员代为管理。
- 项目协作者：只能邀请个人开发者。拥有者或组织管理员可在项目设置中添加/移除协作者；协作者可以一起编辑项目与设置可自助状态，但不能删除项目或管理协作者。
- 项目转移：拥有者可以在个人与组织之间转移项目；组织项目转移给个人后，原组织管理员不再自动拥有项目权限。
- 项目审查状态：待审查 / 已核验 / 联盟认证，由管理员维护；新建项目默认待审查，详情页会展示核验提示。
- 项目展示状态：正常 / 隐藏 / 下架 / 屏蔽 / 推荐 / 优秀项目，可在后台扩展，与审查状态相互独立。
- 项目类型：启动器（游戏/服务器）、辅助软件、其他软件、面板、材质包、组件，可在后台扩展。
- 组织：开发者申请创建 → 管理员审核 → 公开；创始人/管理员可按短名邀请已认证开发者。
- 公告：仅管理员可发布；草稿/发布、置顶、分类，可勾选“显示在仪表盘”。
- 评优：管理员可创建评优，配置名称、类型、状态、是否投票与奖项名称；官网展示公开评优。

## 公开 API

- OpenAPI 3.1：`/api/v1/openapi.json`（站内不再提供使用文档页）
- 端点：`/api/v1/{health,meta,stats,projects,organizations,members,posts}`
- 只读、匿名、CORS `*`；列表 60s 边缘缓存，详情支持 ETag/304；默认 120 次/分钟/IP。
- 项目响应包含拥有者、审查状态；不返回邮箱、审核备注或未公开项目。
- 不提供第三方写入与 API Key；成员操作在官网登录后完成。

## 主要目录

```
app/(site)/          公开站点：首页、项目、组织、成员、博客、关于、评优、加入、法务
app/(auth)/          登录 / 注册 / 找回密码
app/dashboard/       控制台与 /admin 管理后台
app/api/v1/          公开只读 API
app/api/upload/      图片上传（PNG/JPEG/WebP，校验 magic bytes）
components/          BoardUI 组件、品牌、表单、卡片、控制台外壳
content/             站点文案、法务文案（随仓库评审）
lib/                 认证、查询、校验、API、Supabase 客户端
supabase/migrations/ 结构、RLS、Storage、种子
scripts/             迁移、管理员初始化、E2E
tests/               单元测试与 RLS 测试
```

## 脚本

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 开发服务器 |
| `pnpm build` / `pnpm start` | 生产构建 / 启动 |
| `pnpm lint` | ESLint |
| `pnpm test` | 单元测试（Node 原生 TS 运行器） |
| `pnpm db:migrate` / `pnpm db:status` | 迁移 / 查看状态 |
| `pnpm admin:bootstrap` / `pnpm admin:grant` | 创建管理员 / 提拔已有账号 |
| `pnpm e2e:api` / `pnpm test:db` | 真实 Supabase 的 API/RLS/Storage 流程测试 |
| `pnpm e2e:ui` | Playwright + 本机 Edge 截图与页面冒烟 |
| `pnpm e2e:project` | 通过真实表单发布一个项目并验证公开页 |
| `pnpm demo:seed-users` / `pnpm demo:seed` / `pnpm demo:cleanup` | 演示账号与内容 / 清理 |
| `pnpm check` | lint + 单测 + 构建 |

### 演示数据（可选）

如果只想先看完整效果，可以创建临时测试账号与示例内容：

```bash
node --env-file=.env.local scripts/seed-test-users.mjs
node --env-file=.env.local scripts/seed-demo.mjs
node scripts/e2e-ui.mjs          # 截图输出到 .artifacts/screens/
node --env-file=.env.local scripts/e2e-project.mjs
node --env-file=.env.local scripts/cleanup-demo.mjs   # 验收后清理
```

测试账号统一为 `@mcda.test`，密码由 `MCDA_TEST_PASSWORD` 控制（默认 `McdaTest!2026`）。**上线前务必执行 `cleanup-demo.mjs` 并创建你自己的管理员账号。**

## 安全说明

- 所有数据库访问都通过用户会话 + RLS；应用不持有 `service_role` 密钥。
- 状态流转、角色变更、组织审核由 security-definer RPC 与触发器校验，直接改表无法越权。
- 上传只接受 PNG/JPEG/WebP，按文件头识别，拒绝 SVG；写入限制在本人目录。
- README 使用 `react-markdown` 渲染，不启用原始 HTML；外链自动加 `nofollow ugc`。
- 公开 API 不读取 Cookie，不返回邮箱、审核备注或未公开项目。

## 已知限制 / 上线前

- 邮箱确认开启时必须先配 SMTP，否则真实用户无法完成注册。
- 评优为管理端配置 + 官网展示；报名与投票流程尚未实现，`是否投票` 目前是展示配置。
- 极验在本地未配置时跳过；生产环境必须配置 captcha_id 与 captcha_key，服务端校验失败时按失败关闭处理。
- 浏览器页面缓存使用 Next 客户端路由缓存（`staleTimes`），静态资源与公开 API 使用 HTTP 缓存；登录态 HTML 不做公共强缓存。
- 公开 API 只读；第三方写入需要额外的 PAT（个人访问令牌）阶段。
- 法务文案（用户协议 / 隐私政策 / 免责声明）上线前请自行复核。
- 站点默认处于「筹备中」，可在管理后台 → 站点设置切换为「正式联盟」。

## License

成员项目版权归各开发者所有。
