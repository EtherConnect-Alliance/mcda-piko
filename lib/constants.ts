export const SITE = {
  shortName: "MCDA",
  nameZh: "Minecraft中国开发者联盟",
  nameEn: "Minecraft China Developer Alliance",
  tagline: "联合开发者，让作品被看见",
  subline:
    "MCDA 是一个由《Minecraft》第三方开发者与组织联合发起的联盟。我们连接开发者、展示项目、评选优秀作品。",
  disclaimer:
    "Minecraft® 是 Mojang AB 的注册商标。MCDA 是独立联盟组织，与 Mojang、Microsoft、网易无隶属关系。",
  contactEmail: "mcda@mail.lingke.ink",
} as const;

export const ROLE_LABELS = {
  user: "用户",
  developer: "开发者",
  admin: "开发者·STAFF",
} as const;

export const ROLE_CHIP = {
  user: "neutral",
  developer: "blue",
  admin: "purple",
} as const;

export const PROFILE_STATUS_LABELS = {
  active: "正常",
  suspended: "已停用",
} as const;

export const ORG_ROLE_LABELS = {
  founder: "创始人",
  admin: "管理员",
  member: "成员",
} as const;

export const ORG_STATUS_LABELS = {
  pending: "待审核",
  active: "正常",
  rejected: "未通过",
  suspended: "已停用",
} as const;

export const ORG_STATUS_CHIP = {
  pending: "yellow",
  active: "lime",
  rejected: "rose",
  suspended: "neutral",
} as const;

export const OPEN_SOURCE_LABELS = {
  full: "完全开源",
  partial: "部分开源",
  closed: "闭源",
} as const;

export const OPEN_SOURCE_CHIP = {
  full: "lime",
  partial: "cyan",
  closed: "neutral",
} as const;

export const REVIEW_STATUS_LABELS = {
  pending: "待审查",
  verified: "已核验",
  certified: "联盟认证",
} as const;

export const REVIEW_STATUS_CHIP = {
  pending: "yellow",
  verified: "lime",
  certified: "blue",
} as const;

export const REVIEW_PENDING_NOTICE =
  "该项目由已认证的开发者提交，但是 MCDA 还未进行项目审查与核验，短期内不建议使用该项目。";

export const AWARD_TYPE_LABELS = {
  internal: "内部评选",
  open: "报名评选",
} as const;

export const AWARD_STATUS_LABELS = {
  upcoming: "即将开始",
  registration: "接受报名",
  judging: "正在评选",
  announced: "公示",
  hidden: "隐藏",
  unpublished: "未发布",
} as const;

export const AWARD_STATUS_CHIP = {
  upcoming: "cyan",
  registration: "lime",
  judging: "yellow",
  announced: "blue",
  hidden: "neutral",
  unpublished: "gray",
} as const;

export const PUBLIC_AWARD_STATUSES = [
  "upcoming",
  "registration",
  "judging",
  "announced",
] as const;

export const POST_CATEGORY_LABELS = {
  announcement: "公告",
  change: "变更记录",
  member: "成员动态",
  event: "联盟活动",
} as const;

export type PostCategory = keyof typeof POST_CATEGORY_LABELS;

export const POST_STATUS_LABELS = {
  draft: "草稿",
  published: "已发布",
} as const;

export const APPLICATION_STATUS_LABELS = {
  pending: "待审核",
  approved: "已通过",
  rejected: "未通过",
} as const;

export const APPLICATION_STATUS_CHIP = {
  pending: "yellow",
  approved: "lime",
  rejected: "rose",
} as const;

/** Fallbacks used when a status row is missing (it should not happen after
 *  the seed migration, but keeps public pages resilient). */
export const FALLBACK_STATUS = {
  key: "normal",
  label: "正常",
  tone: "soft" as const,
  list_visible: true,
  detail_visibility: "public" as const,
  owner_settable: true,
  sort: 40,
};

export const PUBLIC_PROJECT_STATUS_KEYS = ["normal", "recommended", "excellent"] as const;

export const PROJECT_LIST_PAGE_SIZE = 12;
export const MEMBER_LIST_PAGE_SIZE = 24;
export const ORG_LIST_PAGE_SIZE = 24;
export const BLOG_LIST_PAGE_SIZE = 10;
export const ADMIN_LIST_PAGE_SIZE = 20;

export const MAX_ICON_BYTES = 2 * 1024 * 1024;
export const MAX_COVER_BYTES = 5 * 1024 * 1024;

export const SHORT_ID_PATTERN = /^[a-z0-9][a-z0-9-]{2,31}$/;
export const HANDLE_PATTERN = /^[a-z0-9][a-z0-9_-]{2,31}$/;
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{2,47}$/;

export const RESERVED_HANDLES = new Set([
  "admin",
  "administrator",
  "api",
  "auth",
  "blog",
  "dashboard",
  "docs",
  "help",
  "login",
  "logout",
  "mcda",
  "members",
  "organizations",
  "projects",
  "register",
  "root",
  "settings",
  "standards",
  "support",
  "system",
]);

/** Paths that only administrators may reach. */
export const ADMIN_ROOT = "/dashboard/admin";

export const NAV_ITEMS = [
  { href: "/projects", label: "项目" },
  { href: "/organizations", label: "组织" },
  { href: "/members", label: "成员" },
  { href: "/blog", label: "博客" },
  { href: "/about", label: "关于" },
] as const;

export const FOOTER_GROUPS = [
  {
    title: "关于",
    links: [
      { href: "/about", label: "关于 MCDA" },
      { href: "/join", label: "加入我们" },
      { href: "/awards", label: "年度评优" },
      { href: "/blog", label: "新闻动态" },
    ],
  },
  {
    title: "联盟",
    links: [
      { href: "/projects", label: "项目目录" },
      { href: "/organizations", label: "组织目录" },
      { href: "/members", label: "开发者目录" },
    ],
  },
  {
    title: "参与",
    links: [
      { href: "/dashboard", label: "控制台" },
      { href: "/register", label: "注册账号" },
      { href: "/join", label: "加入联盟" },
    ],
  },
  {
    title: "法务",
    links: [
      { href: "/legal/terms", label: "用户协议" },
      { href: "/legal/privacy", label: "隐私政策" },
      { href: "/legal/disclaimer", label: "免责声明" },
    ],
  },
] as const;
