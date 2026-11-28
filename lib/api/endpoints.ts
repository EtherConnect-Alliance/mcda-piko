export interface ApiParamDoc {
  name: string;
  description: string;
  schema: { type: "string" | "integer" | "boolean"; enum?: string[]; default?: string | number };
  required?: boolean;
}

export interface ApiEndpoint {
  method: "GET";
  /** OpenAPI path, relative to the `/api/v1` server. */
  path: string;
  summary: string;
  description: string;
  tag: "system" | "projects" | "organizations" | "members" | "posts";
  pathParams?: ApiParamDoc[];
  queryParams?: ApiParamDoc[];
  response:
    | { kind: "single"; schema: string; description: string }
    | { kind: "list"; itemSchema: string; description: string }
    | { kind: "openapi" };
}

export const API_ENDPOINTS: ApiEndpoint[] = [
  {
    method: "GET",
    path: "/health",
    summary: "健康检查",
    description: "返回服务存活状态与当前 API 版本。不缓存。",
    tag: "system",
    response: { kind: "single", schema: "Health", description: "服务正常" },
  },
  {
    method: "GET",
    path: "/meta",
    summary: "元数据",
    description:
      "项目类型、公开状态、博客分类、开源状态与排序选项。客户端可据此渲染筛选器，无需硬编码。",
    tag: "system",
    response: { kind: "single", schema: "Meta", description: "站点公开元数据" },
  },
  {
    method: "GET",
    path: "/stats",
    summary: "统计",
    description: "公开项目、已认证开发者、技术组织与标准数量。缓存 5 分钟。",
    tag: "system",
    response: { kind: "single", schema: "Stats", description: "站点统计" },
  },
  {
    method: "GET",
    path: "/projects",
    summary: "项目列表",
    description:
      "分页返回公开项目。只包含可列出的状态（正常、推荐、优秀项目）。搜索词会匹配名称、简称与 README。",
    tag: "projects",
    queryParams: [
      { name: "q", description: "搜索词，最长 64 字符", schema: { type: "string" } },
      { name: "type", description: "项目类型 key，见 /meta", schema: { type: "string" } },
      {
        name: "status",
        description: "状态筛选",
        schema: { type: "string", enum: ["normal", "recommended", "excellent"] },
      },
      {
        name: "openSource",
        description: "开源状态",
        schema: { type: "string", enum: ["full", "partial", "closed"] },
      },
      {
        name: "sort",
        description: "排序方式",
        schema: { type: "string", enum: ["rank", "newest", "name"], default: "rank" },
      },
      { name: "organization", description: "按组织 slug 过滤", schema: { type: "string" } },
      { name: "owner", description: "按开发者 handle 过滤", schema: { type: "string" } },
      { name: "page", description: "页码，从 1 开始", schema: { type: "integer", default: 1 } },
      {
        name: "pageSize",
        description: "每页数量，1–100",
        schema: { type: "integer", default: 20 },
      },
    ],
    response: { kind: "list", itemSchema: "ProjectSummary", description: "项目列表" },
  },
  {
    method: "GET",
    path: "/projects/{shortId}",
    summary: "项目详情",
    description: "按短 ID 返回公开项目，包含 README 与法务链接。支持 ETag。",
    tag: "projects",
    pathParams: [{ name: "shortId", description: "项目短 ID", schema: { type: "string" }, required: true }],
    response: { kind: "single", schema: "ProjectDetail", description: "项目详情" },
  },
  {
    method: "GET",
    path: "/organizations",
    summary: "组织列表",
    description: "分页返回已通过审核的组织。",
    tag: "organizations",
    queryParams: [
      { name: "q", description: "搜索组织名称或简称", schema: { type: "string" } },
      { name: "page", description: "页码", schema: { type: "integer", default: 1 } },
      { name: "pageSize", description: "每页数量", schema: { type: "integer", default: 20 } },
    ],
    response: { kind: "list", itemSchema: "OrganizationSummary", description: "组织列表" },
  },
  {
    method: "GET",
    path: "/organizations/{slug}",
    summary: "组织详情",
    description: "返回组织资料、成员与最近 20 个公开项目。",
    tag: "organizations",
    pathParams: [{ name: "slug", description: "组织短链", schema: { type: "string" }, required: true }],
    response: { kind: "single", schema: "OrganizationDetail", description: "组织详情" },
  },
  {
    method: "GET",
    path: "/members",
    summary: "开发者列表",
    description: "分页返回已认证开发者。未认证账号不会出现。",
    tag: "members",
    queryParams: [
      { name: "q", description: "搜索昵称或短名", schema: { type: "string" } },
      { name: "page", description: "页码", schema: { type: "integer", default: 1 } },
      { name: "pageSize", description: "每页数量", schema: { type: "integer", default: 20 } },
    ],
    response: { kind: "list", itemSchema: "MemberSummary", description: "开发者列表" },
  },
  {
    method: "GET",
    path: "/members/{handle}",
    summary: "开发者详情",
    description: "返回开发者资料、所属组织与最近 20 个公开项目。",
    tag: "members",
    pathParams: [{ name: "handle", description: "开发者短名", schema: { type: "string" }, required: true }],
    response: { kind: "single", schema: "MemberDetail", description: "开发者详情" },
  },
  {
    method: "GET",
    path: "/posts",
    summary: "公告列表",
    description: "分页返回已发布的联盟公告，置顶优先。",
    tag: "posts",
    queryParams: [
      {
        name: "category",
        description: "公告分类",
        schema: { type: "string", enum: ["announcement", "member", "event"] },
      },
      { name: "page", description: "页码", schema: { type: "integer", default: 1 } },
      { name: "pageSize", description: "每页数量", schema: { type: "integer", default: 20 } },
    ],
    response: { kind: "list", itemSchema: "PostSummary", description: "公告列表" },
  },
  {
    method: "GET",
    path: "/posts/{slug}",
    summary: "公告详情",
    description: "返回公告 Markdown 正文。客户端渲染时请自行转义或过滤。",
    tag: "posts",
    pathParams: [{ name: "slug", description: "公告短链", schema: { type: "string" }, required: true }],
    response: { kind: "single", schema: "PostDetail", description: "公告详情" },
  },
  {
    method: "GET",
    path: "/openapi.json",
    summary: "OpenAPI 文档",
    description: "本 API 的 OpenAPI 3.1 描述，可用于生成客户端。",
    tag: "system",
    response: { kind: "openapi" },
  },
];

export function endpointHref(endpoint: ApiEndpoint) {
  return `/api/v1${endpoint.path}`;
}
