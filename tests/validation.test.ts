import assert from "node:assert/strict";
import { test } from "node:test";

import { parseListQuery } from "@/lib/api/params.ts";
import {
  awardSchema,
  claimApplicationSchema,
  completeProfileSchema,
  postSchema,
  projectCreateSchema,
  projectReviewSchema,
  projectTransferSchema,
  registerSchema,
} from "@/lib/validation.ts";

test("parseListQuery applies defaults", () => {
  const result = parseListQuery(new URL("https://mcda.test/api/v1/projects"));
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.page, 1);
    assert.equal(result.data.pageSize, 20);
    assert.equal(result.data.sort, "rank");
  }
});

test("parseListQuery rejects unknown enums and oversized pages", () => {
  const result = parseListQuery(
    new URL("https://mcda.test/api/v1/projects?status=pending&pageSize=500"),
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.details.some((detail) => detail.param === "status"));
    assert.ok(result.details.some((detail) => detail.param === "pageSize"));
  }
});

test("project schema requires every public field", () => {
  const result = projectCreateSchema.safeParse({});
  assert.equal(result.success, false);
  if (!result.success) {
    const fields = new Set(result.error.issues.map((issue) => issue.path[0]));
    for (const field of [
      "name",
      "shortName",
      "shortId",
      "typeKey",
      "openSource",
      "license",
      "websiteUrl",
      "docsUrl",
      "copyrightText",
      "privacyUrl",
      "termsUrl",
      "readme",
      "iconUrl",
      "coverUrl",
      "confirmRights",
    ]) {
      assert.ok(fields.has(field), `missing validation for ${field}`);
    }
  }
});

test("project promo images accept an ordered URL list up to the limit", () => {
  const promoImages = projectCreateSchema.shape.promoImages;
  assert.equal(promoImages.safeParse(JSON.stringify(["https://mcda.test/one.webp"])).success, true);
  assert.equal(promoImages.safeParse(JSON.stringify(["javascript:alert(1)"])).success, false);
  assert.equal(promoImages.safeParse(JSON.stringify(Array(11).fill("https://mcda.test/image.webp"))).success, false);
});

test("register schema requires matching passwords and terms", () => {
  const base = {
    email: "dev@mcda.test",
    password: "correct-horse",
    confirmPassword: "correct-horse",
    acceptTerms: "on",
  };
  assert.equal(registerSchema.safeParse(base).success, true);
  assert.equal(registerSchema.safeParse({ ...base, confirmPassword: "nope" }).success, false);
  assert.equal(registerSchema.safeParse({ ...base, acceptTerms: "" }).success, false);
});

test("complete profile requires an avatar and a valid public ID", () => {
  const base = {
    displayName: "测试开发者",
    handle: "dev-user",
    avatarUrl: "https://mcda.test/avatar.webp",
  };
  assert.equal(completeProfileSchema.safeParse(base).success, true);
  assert.equal(completeProfileSchema.safeParse({ ...base, avatarUrl: "" }).success, false);
  assert.equal(completeProfileSchema.safeParse({ ...base, handle: "invalid id" }).success, false);
});

test("claim application requires proof and a GitHub personal profile", () => {
  const base = {
    targetType: "project",
    targetId: "4b5ee46f-0a63-4f0f-b19a-f49333a06a65",
    proof: "我是该项目的主要维护者，可以验证仓库提交记录与官方发布渠道。",
    githubUrl: "https://github.com/example-user",
  };
  assert.equal(claimApplicationSchema.safeParse(base).success, true);
  assert.equal(claimApplicationSchema.safeParse({ ...base, githubUrl: `${base.githubUrl}/` }).success, true);
  assert.equal(claimApplicationSchema.safeParse({ ...base, proof: "太短" }).success, false);
  assert.equal(claimApplicationSchema.safeParse({ ...base, proof: "" }).success, false);
  assert.equal(claimApplicationSchema.safeParse({ ...base, githubUrl: "" }).success, false);
  assert.equal(claimApplicationSchema.safeParse({ ...base, githubUrl: `${base.githubUrl}/repository` }).success, false);
  assert.equal(claimApplicationSchema.safeParse({ ...base, githubUrl: "https://github.com.evil.test/example" }).success, false);
  assert.equal(claimApplicationSchema.safeParse({ ...base, githubUrl: `${base.githubUrl}?tab=repositories` }).success, false);
  assert.equal(claimApplicationSchema.safeParse({ ...base, targetId: "not-a-uuid" }).success, false);
});

test("claim target type and project owner modes stay explicit", () => {
  assert.equal(claimApplicationSchema.shape.targetType.safeParse("organization").success, true);
  assert.equal(claimApplicationSchema.shape.targetType.safeParse("unknown").success, false);
  assert.equal(projectCreateSchema.shape.ownerKind.safeParse("user").success, true);
  assert.equal(projectCreateSchema.shape.ownerKind.safeParse("organization").success, true);
  assert.equal(projectCreateSchema.shape.organizationId.safeParse("").success, true);
  assert.equal(projectCreateSchema.shape.organizationId.safeParse("not-a-uuid").success, false);
});

test("award names are parsed from newline text with bounds", () => {
  const base = {
    name: "2026 年度评优",
    type: "internal",
    status: "upcoming",
    awardNames: "年度优秀启动器\n年度新锐开发者",
  };
  const parsed = awardSchema.safeParse(base);
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.deepEqual(parsed.data.awardNames, ["年度优秀启动器", "年度新锐开发者"]);
  }
  assert.equal(awardSchema.safeParse({ ...base, awardNames: "" }).success, false);
  assert.equal(
    awardSchema.safeParse({ ...base, awardNames: Array(21).fill("奖项").join("\n") }).success,
    false,
  );
  assert.equal(awardSchema.safeParse({ ...base, status: "unknown" }).success, false);
  assert.equal(awardSchema.safeParse({ ...base, type: "unknown" }).success, false);
});

test("project review status is limited to the three public states", () => {
  const projectId = "4b5ee46f-0a63-4f0f-b19a-f49333a06a65";
  assert.equal(
    projectReviewSchema.safeParse({ projectId, reviewStatus: "pending", note: "" }).success,
    true,
  );
  assert.equal(
    projectReviewSchema.safeParse({ projectId, reviewStatus: "certified" }).success,
    true,
  );
  assert.equal(
    projectReviewSchema.safeParse({ projectId, reviewStatus: "unknown" }).success,
    false,
  );
});

test("project transfer requires a target organization or a valid handle", () => {
  const projectId = "4b5ee46f-0a63-4f0f-b19a-f49333a06a65";
  assert.equal(
    projectTransferSchema.safeParse({
      projectId,
      targetType: "organization",
      organizationId: "4b5ee46f-0a63-4f0f-b19a-f49333a06a65",
    }).success,
    true,
  );
  assert.equal(
    projectTransferSchema.safeParse({ projectId, targetType: "organization", organizationId: "" })
      .success,
    false,
  );
  assert.equal(
    projectTransferSchema.safeParse({ projectId, targetType: "user", handle: "dev-user" }).success,
    true,
  );
  assert.equal(
    projectTransferSchema.safeParse({ projectId, targetType: "user", handle: "bad handle" }).success,
    false,
  );
});

test("posts expose the dashboard announcement flag with a safe default", () => {
  const base = {
    title: "测试公告",
    category: "announcement",
    content: "这是一段用于验证公告校验的正文内容，至少二十个字符。",
    status: "published",
  };
  const parsed = postSchema.safeParse(base);
  assert.equal(parsed.success, true);
  if (parsed.success) assert.equal(parsed.data.showOnDashboard, false);
  assert.equal(postSchema.safeParse({ ...base, showOnDashboard: true }).success, true);
});
