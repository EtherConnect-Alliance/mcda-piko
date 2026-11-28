import { z } from "zod";

import { SITE } from "@/lib/constants";
import { getSiteUrl } from "@/lib/env";

import { API_ENDPOINTS } from "./endpoints";
import {
  apiErrorSchema,
  apiMetaSchema,
  healthSchema,
  memberDetailSchema,
  memberSummarySchema,
  metaSchema,
  organizationDetailSchema,
  organizationSummarySchema,
  postDetailSchema,
  postSummarySchema,
  projectDetailSchema,
  projectSummarySchema,
  statsSchema,
} from "./schemas";

const SCHEMAS: Record<string, z.ZodType> = {
  Error: apiErrorSchema,
  PageMeta: apiMetaSchema,
  Health: healthSchema,
  Meta: metaSchema,
  Stats: statsSchema,
  ProjectSummary: projectSummarySchema,
  ProjectDetail: projectDetailSchema,
  OrganizationSummary: organizationSummarySchema,
  OrganizationDetail: organizationDetailSchema,
  MemberSummary: memberSummarySchema,
  MemberDetail: memberDetailSchema,
  PostSummary: postSummarySchema,
  PostDetail: postDetailSchema,
};

function toSchema(schema: z.ZodType) {
  const json = z.toJSONSchema(schema, { io: "output" }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

function ref(name: string) {
  return { $ref: `#/components/schemas/${name}` };
}

function listSchema(itemSchema: string) {
  return {
    type: "object",
    required: ["data", "meta"],
    properties: {
      data: { type: "array", items: ref(itemSchema) },
      meta: ref("PageMeta"),
    },
  };
}

export function buildOpenApiDocument() {
  const components = {
    schemas: Object.fromEntries(
      Object.entries(SCHEMAS).map(([name, schema]) => [name, toSchema(schema)]),
    ),
    responses: {
      BadRequest: {
        description: "参数校验失败",
        content: { "application/json": { schema: ref("Error") } },
      },
      NotFound: {
        description: "资源不存在或未公开",
        content: { "application/json": { schema: ref("Error") } },
      },
      TooManyRequests: {
        description: "触发限流",
        content: { "application/json": { schema: ref("Error") } },
      },
      InternalError: {
        description: "服务端错误",
        content: { "application/json": { schema: ref("Error") } },
      },
    },
  };

  const paths: Record<string, unknown> = {};

  for (const endpoint of API_ENDPOINTS) {
    const parameters = [
      ...(endpoint.pathParams ?? []).map((param) => ({
        name: param.name,
        in: "path",
        required: true,
        description: param.description,
        schema: param.schema,
      })),
      ...(endpoint.queryParams ?? []).map((param) => ({
        name: param.name,
        in: "query",
        required: Boolean(param.required),
        description: param.description,
        schema: param.schema,
      })),
    ];

    const okSchema =
      endpoint.response.kind === "single"
        ? {
            type: "object",
            required: ["data"],
            properties: { data: ref(endpoint.response.schema) },
          }
        : endpoint.response.kind === "list"
          ? listSchema(endpoint.response.itemSchema)
          : { type: "object" };

    const okDescription =
      endpoint.response.kind === "openapi"
        ? "OpenAPI 3.1 文档"
        : endpoint.response.description;

    paths[endpoint.path] = {
      get: {
        tags: [endpoint.tag],
        summary: endpoint.summary,
        description: endpoint.description,
        operationId: `get_${endpoint.path.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "")}`,
        ...(parameters.length > 0 ? { parameters } : {}),
        responses: {
          "200": {
            description: okDescription,
            content: { "application/json": { schema: okSchema } },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "404": { $ref: "#/components/responses/NotFound" },
          "429": { $ref: "#/components/responses/TooManyRequests" },
          "500": { $ref: "#/components/responses/InternalError" },
        },
      },
    };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "MCDA Public API",
      version: "1.0.0",
      summary: "Minecraft中国开发者联盟公开数据 API",
      description:
        "只读、匿名、支持跨域的公开数据接口。返回公开项目、组织、开发者、公告、标准与统计；不包含任何私有字段，也不提供写入能力。成员操作请在官网登录后完成。",
      contact: { email: SITE.contactEmail },
    },
    servers: [{ url: `${getSiteUrl()}/api/v1`, description: "站点 API v1" }],
    tags: [
      { name: "system", description: "健康检查与元数据" },
      { name: "projects", description: "项目目录" },
      { name: "organizations", description: "技术组织" },
      { name: "members", description: "已认证开发者" },
      { name: "posts", description: "联盟公告" },
    ],
    paths,
    components,
  };
}
