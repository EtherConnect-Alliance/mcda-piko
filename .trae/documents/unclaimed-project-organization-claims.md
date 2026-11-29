# 待认领项目 / 组织功能实施计划

## Context

当前组织必须有 `founder_id`，项目也必须在个人与组织所有者之间二选一，因此无法表达“已公开但尚未绑定账户”的条目。本次将增加管理员预建待认领条目、访客/用户提交认领材料、管理员审核并原子绑定所有权的完整闭环。

已确认的产品规则：
- 认领申请必须由管理员审核，通过后才绑定到申请人账户；驳回需填写原因，之后可重新申请。
- 绑定待认领组织的项目仍归属该组织。项目详情页显示未认领提示，但申请目标是所属组织；组织认领成功后，其下项目一并获得管理方，不单独转成个人项目。

## 1. 数据模型与数据库约束

新增 `supabase/migrations/0009_claims.sql`：
- `organizations` 增加 `claimable boolean not null default false`，允许 `founder_id` 为空；通过检查约束保证“待认领组织无创始人且为 active，普通组织必须有创始人”。
- `projects` 增加 `claimable boolean not null default false`，调整现有 `projects_owner_exactly_one`：独立待认领项目两个所有者均为空；普通项目（包括绑定待认领组织的项目）仍恰有一个所有者。
- 新建 `claim_applications`，包含目标类型、项目/组织外键、申请人、证明信息、GitHub 个人主页、状态、审核意见/审核人/审核时间和创建时间。检查约束确保目标类型与外键严格对应，证明为 20–2000 字。
- 用部分唯一索引限制同一申请人对同一目标仅有一条 pending 申请；允许多个用户竞争同一目标，审核通过后自动驳回其余待审申请。
- 启用 RLS：申请人只能查看自己的记录，管理员可查看全部；客户端不能直接插入、修改或删除，写入统一走安全 RPC。撤销不必要的 public/anon 执行权限，并显式授权 authenticated。
- 更新现有所有者字段守卫，确保普通用户不能自行修改 `claimable`、组织创始人或项目所有者。

## 2. 事务 RPC 与 Server Actions

在迁移中新增安全、带固定 `search_path` 的 RPC：
- `admin_create_unclaimed_organization`：仅管理员，创建 active、无 founder、可公开访问的待认领组织。
- `admin_create_unclaimed_project`：仅管理员；支持独立待认领项目，以及校验后绑定到仍为 active/claimable 的组织。
- `submit_claim_application`：仅登录且 active 的账号；重新核验目标仍可认领，再保存证明与 GitHub 地址，防止仅凭隐藏按钮绕过权限。
- `review_claim_application`：仅管理员；锁定申请与目标，拒绝重复审核。项目通过后设置 `owner_user_id` 并清除 `claimable`；组织通过后设置 founder、清除 `claimable` 并原子创建唯一 founder 成员。所有变更在同一事务中成功或回滚。

新增 `lib/actions/claims.ts`，复用 `lib/actions/helpers.ts` 的 `actionUser`、`actionAdmin`、`parseWith` 和 `lib/errors.ts` 的错误格式，封装管理员创建、用户申请和审核动作；成功后调用 `revalidatePath` 刷新公开详情、目录及后台页面。

在 `lib/validation.ts` 增加认领 schema：证明信息必填并限制长度；GitHub 仅接受 `https://github.com/<username>` 形式的个人主页，拒绝仓库路径、查询串和仿冒域名。沿用现有 `reviewSchema` 处理审核，并保留驳回原因必填规则。

## 3. 管理员创建入口与审核队列

- 新增 `/dashboard/admin/organizations/new` 和 `/dashboard/admin/projects/new` 页面，复用 `components/dashboard/organization-form.tsx`、`components/dashboard/project-form.tsx` 的字段与 BoardUI 组件，通过明确的管理员模式切换 action，不影响普通开发者的申请/发布流程。
- 组织表单在管理员模式显示“创建待认领组织”的说明与提交文案。
- 项目表单在管理员模式提供“独立待认领项目 / 绑定待认领组织”选择；绑定模式只列出仍可认领的 active 组织，服务端 RPC 再校验一次。
- 在 `app/dashboard/admin/organizations/page.tsx`、`app/dashboard/admin/projects/page.tsx` 增加对应创建按钮和“待认领”状态标识。
- 新增 `/dashboard/admin/claims/page.tsx` 与 `lib/queries/claims.ts`，复用 `app/dashboard/admin/applications/page.tsx` 的卡片、头像、状态和审核表单模式，展示认领目标、申请人、证明、GitHub 链接及最近处理记录。
- 将“认领审核”加入现有 `SectionTabs`；更新 `components/dashboard/dashboard-shell.tsx` 的管理员路由匹配和 `getAdminCounts`，让待审认领计入审核角标，并在管理概览增加入口。

## 4. 详情页认领提示与申请交互

新增 `components/claims/claim-panel.tsx`，放入：
- `app/(site)/projects/[shortId]/page.tsx`
- `app/(site)/organizations/[slug]/page.tsx`

右侧 `aside` 顶部展示 BoardUI 风格提示卡：
- 标题按当前页面显示“该项目还未认领。”或“该组织还未认领。”。
- 正文使用“该项目或组织还没有绑定到一个帐户上，您可以创建账户或者用已有的账户申请认领。”。
- 游客显示“创建账户”和“已有账户登录”；登录回跳沿用 `/login?next=...` 的安全内部路径模式。
- 已登录用户通过 BoardUI `Modal` 打开申请表单，填写证明信息与 GitHub 个人主页；复用 `Input`、`Textarea`、`Button`、`FormMessage`。
- 当前用户已有待审申请时显示审核中状态，不重复开放表单；提交成功、审核完成后刷新详情状态。
- 对绑定待认领组织的项目，补充说明实际认领的是所属组织，并链接到该组织；组织认领后提示卡自动消失。
- 无所有者的项目维护者区域显示“待认领”，不再显示“未知开发者”；组织无成员时提供合适的空状态。

同步更新 `lib/types.ts`、`lib/queries/projects.ts` 的关联查询和 `lib/queries/organizations.ts`，携带 `claimable`、可空 founder 及有效认领目标信息。

## 5. 验证

- 扩展 `tests/validation.test.ts`：证明长度、合法 GitHub 主页、仓库/仿冒域名/空值拒绝，以及管理员创建模式校验。
- 扩展 `scripts/e2e-api.mjs` 覆盖：非管理员创建被拒、普通用户直接改所有者被拒、匿名/登录申请、重复 pending、项目与组织审核通过、唯一 founder、组织项目随组织获得管理方、驳回后重申、重复审核与并发竞争、RLS 数据隔离。
- 执行 `pnpm test`、`pnpm lint`、`pnpm build`（或完整 `pnpm check`）；环境具备 Supabase 凭据时按项目迁移流程执行 `0009_claims.sql` 并运行 `pnpm test:db`。
- 启动页面验证管理员创建、游客登录/注册入口、移动端右侧提示卡布局、Modal 键盘操作与焦点、表单错误/加载/成功/待审状态，以及亮色/暗色显示。
