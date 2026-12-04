import { z } from "zod";

import {
  HANDLE_PATTERN,
  OPEN_SOURCE_LABELS,
  POST_CATEGORY_LABELS,
  SHORT_ID_PATTERN,
  SLUG_PATTERN,
} from "@/lib/constants";

const url = z
  .string()
  .trim()
  .max(500)
  .refine((value) => /^https?:\/\/[^\s]+$/i.test(value), "请输入以 http:// 或 https:// 开头的链接");

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value), "请输入以 http:// 或 https:// 开头的链接");

export const emailSchema = z.string().trim().toLowerCase().email("请输入有效的邮箱地址").max(254);

export const passwordSchema = z.string().min(8, "密码至少 8 位").max(72, "密码最多 72 位");

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(HANDLE_PATTERN, "短名需为 3–32 位小写字母、数字、下划线或连字符，并以字母或数字开头");

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
  acceptTerms: z.literal("on", { message: "请先阅读并同意用户协议与隐私政策" }),
}).refine((value) => value.password === value.confirmPassword, {
  message: "两次输入的密码不一致",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "请输入密码"),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "昵称至少 2 个字符").max(40, "昵称最多 40 个字符"),
  handle: handleSchema,
  bio: z.string().trim().max(500, "简介最多 500 个字符").optional().default(""),
  avatarUrl: optionalUrl.optional().default(""),
  links: z
    .array(z.object({ label: z.string().trim().max(20), url: z.string().trim().max(500) }))
    .max(5, "最多 5 个链接")
    .optional()
    .default([]),
});

export const completeProfileSchema = profileSchema.extend({
  avatarUrl: url,
});

export const passwordChangeSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

export const developerApplicationSchema = z.object({
  statement: z.string().trim().min(20, "请至少写 20 个字介绍你的项目与开发方向").max(2000),
  portfolio: optionalUrl.optional().default(""),
});

export const claimApplicationSchema = z.object({
  targetType: z.enum(["project", "organization"]),
  targetId: z.string().uuid("认领目标无效"),
  proof: z
    .string()
    .trim()
    .min(20, "请至少用 20 个字说明你与该项目或组织的关系及认领依据")
    .max(2000, "证明信息最多 2000 个字符"),
  githubUrl: z
    .string()
    .trim()
    .max(100, "GitHub 个人主页链接过长")
    .regex(
      /^https:\/\/github\.com\/[a-z0-9][a-z0-9-]{0,38}\/?$/i,
      "请输入 GitHub 个人主页，例如 https://github.com/username",
    ),
});

export const organizationSchema = z.object({
  name: z.string().trim().min(2, "组织名称至少 2 个字符").max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(SLUG_PATTERN, "组织短链需为 3–48 位小写字母、数字或连字符"),
  shortName: z.string().trim().max(20).optional().default(""),
  description: z.string().trim().min(20, "组织简介至少 20 个字符").max(1000),
  websiteUrl: optionalUrl.optional().default(""),
  contact: z.string().trim().max(100).optional().default(""),
  iconUrl: optionalUrl.optional().default(""),
  coverUrl: optionalUrl.optional().default(""),
});

export const inviteSchema = z.object({
  handle: z.string().trim().toLowerCase().min(1, "请输入被邀请开发者的短名"),
  role: z.enum(["admin", "member"]).default("member"),
});

const ownerKind = z.enum(["user", "organization"]);

const promoImages = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    if (!value) return [];
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  },
  z.array(url).max(10, "宣传图最多上传 10 张").default([]),
);

export const projectCreateSchema = z.object({
  name: z.string().trim().min(2, "名称至少 2 个字符").max(60),
  shortName: z.string().trim().min(1, "请填写简称").max(20),
  shortId: z
    .string()
    .trim()
    .toLowerCase()
    .regex(SHORT_ID_PATTERN, "短 ID 需为 3–32 位小写字母、数字或连字符"),
  typeKey: z.string().trim().min(2).max(40),
  openSource: z.enum(["full", "partial", "closed"]),
  license: z.string().trim().min(1, "请填写协议").max(100),
  websiteUrl: url,
  docsUrl: url,
  copyrightText: z.string().trim().min(1, "请填写版权信息").max(500),
  privacyUrl: url,
  termsUrl: url,
  readme: z.string().trim().min(20, "README 至少 20 个字符").max(100000, "README 过长"),
  iconUrl: url,
  coverUrl: url,
  promoImages,
  ownerKind,
  organizationId: z.string().uuid().optional().or(z.literal("")).default(""),
  statusKey: z.string().trim().min(2).max(40),
  confirmRights: z.literal("on", { message: "请确认你拥有发布该项目的权利，并同意项目免责声明" }),
});

export const projectUpdateSchema = projectCreateSchema
  .omit({ shortId: true, ownerKind: true, organizationId: true, confirmRights: true })
  .extend({ statusKey: z.string().trim().max(40).default("") });

export const projectReviewSchema = z.object({
  projectId: z.string().uuid(),
  reviewStatus: z.enum(["pending", "verified", "certified"]),
  note: z.string().trim().max(300).optional().default(""),
});

export const projectMaintainerSchema = z.object({
  projectId: z.string().uuid(),
  handle: handleSchema,
});

export const projectMaintainerRemoveSchema = z.object({
  projectId: z.string().uuid(),
  userId: z.string().uuid(),
});

export const projectTransferSchema = z
  .object({
    projectId: z.string().uuid(),
    targetType: z.enum(["user", "organization"]),
    organizationId: z.string().uuid().optional().or(z.literal("")).default(""),
    handle: z.string().trim().max(40).optional().default(""),
  })
  .superRefine((value, context) => {
    if (value.targetType === "organization" && !value.organizationId) {
      context.addIssue({
        code: "custom",
        path: ["organizationId"],
        message: "请选择要转移到的组织。",
      });
    }
    if (
      value.targetType === "user" &&
      value.handle &&
      !HANDLE_PATTERN.test(value.handle.toLowerCase())
    ) {
      context.addIssue({
        code: "custom",
        path: ["handle"],
        message: "请输入有效的开发者短名。",
      });
    }
  });

export const projectStatusSchema = z.object({
  projectId: z.string().uuid(),
  statusKey: z.string().trim().min(2).max(40),
  note: z.string().trim().max(300).optional().default(""),
});

export const postSchema = z.object({
  title: z.string().trim().min(2, "标题至少 2 个字符").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(SLUG_PATTERN, "短链需为 3–48 位小写字母、数字或连字符")
    .optional()
    .or(z.literal("")),
  category: z.enum(Object.keys(POST_CATEGORY_LABELS) as [keyof typeof POST_CATEGORY_LABELS, ...(keyof typeof POST_CATEGORY_LABELS)[]]),
  excerpt: z.string().trim().max(300).optional().default(""),
  content: z.string().trim().min(20, "正文至少 20 个字符").max(200000),
  coverUrl: optionalUrl.optional().default(""),
  pinned: z.boolean().optional().default(false),
  showOnDashboard: z.boolean().optional().default(false),
  status: z.enum(["draft", "published"]).default("draft"),
});

const awardNames = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  },
  z
    .array(z.string().min(1, "奖项名称不能为空").max(60, "单个奖项名称最多 60 个字符"))
    .min(1, "请至少填写一个奖项名称")
    .max(20, "最多 20 个奖项名称"),
);

export const awardSchema = z.object({
  name: z.string().trim().min(2, "名称至少 2 个字符").max(80, "名称最多 80 个字符"),
  type: z.enum(["internal", "open"]),
  status: z.enum(["upcoming", "registration", "judging", "announced", "hidden", "unpublished"]),
  votingEnabled: z.boolean().optional().default(false),
  awardNames,
  description: z.string().trim().max(1000, "描述最多 1000 个字符").optional().default(""),
});

export const projectTypeSchema = z.object({
  key: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,39}$/, "key 需为小写字母、数字或连字符"),
  label: z.string().trim().min(1, "请填写名称").max(40),
  description: z.string().trim().max(200).optional().default(""),
  sort: z.coerce.number().int().min(0).max(999).default(50),
  isActive: z.boolean().default(true),
});

export const projectStatusSchemaForm = z.object({
  key: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,39}$/, "key 需为小写字母、数字或连字符"),
  label: z.string().trim().min(1, "请填写名称").max(40),
  description: z.string().trim().max(200).optional().default(""),
  sort: z.coerce.number().int().min(0).max(999).default(50),
  tone: z.enum(["orange", "lime", "rose", "yellow", "cyan", "blue", "purple", "neutral", "gray", "soft"]).default("soft"),
  listVisible: z.boolean().default(false),
  detailVisibility: z.enum(["public", "owner", "admin"]).default("owner"),
  ownerSettable: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const siteSettingsSchema = z.object({
  stage: z.enum(["preparing", "live"]),
  announcement: z.string().trim().max(300).optional().default(""),
  contactEmail: z.string().trim().email("请输入有效邮箱").max(254),
  joinOpen: z.boolean().default(true),
});

export const reviewSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional().default(""),
});

export const userRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["user", "developer", "admin"]),
  note: z.string().trim().max(300).optional().default(""),
});

export const userSuspensionSchema = z.object({
  userId: z.string().uuid(),
  suspended: z.boolean(),
  note: z.string().trim().max(300).optional().default(""),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type PostInput = z.infer<typeof postSchema>;
export type AwardInput = z.infer<typeof awardSchema>;

export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !out[key]) out[key] = issue.message;
  }
  return out;
}

export function formString(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
}

export function formBoolean(data: FormData, key: string) {
  return data.get(key) === "on" || data.get(key) === "true" || data.get(key) === "1";
}

export function openSourceLabel(value: keyof typeof OPEN_SOURCE_LABELS) {
  return OPEN_SOURCE_LABELS[value];
}
