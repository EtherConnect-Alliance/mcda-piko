import assert from "node:assert/strict";
import { test } from "node:test";

import { parseListQuery } from "@/lib/api/params.ts";
import { claimApplicationSchema, completeProfileSchema, projectCreateSchema, registerSchema } from "@/lib/validation.ts";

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
