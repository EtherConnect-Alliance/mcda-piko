/** Editorial copy for the public site. Kept out of components so the community
 *  can revise wording without touching layout code. */

export const VALUE_CARDS = [
  {
    title: "开放",
    description: "项目、规则与联盟动态公开，成员可以自由参与讨论与反馈。",
  },
  {
    title: "互通",
    description: "尊重不同的工具与实现，鼓励项目之间的连接、迁移与协作。",
  },
  {
    title: "尊重",
    description: "项目由开发者独立维护，版权与责任归创作者本人所有。",
  },
  {
    title: "共建",
    description: "任何合规的个人开发者与技术组织都可以申请加入，共同建设联盟。",
  },
] as const;

export const DO_CARDS = [
  {
    title: "连接开发者",
    description: "把独立开发者、技术组织与联盟项目聚在一起，减少彼此之间的信息差。",
  },
  {
    title: "展示作品",
    description: "为成员项目提供统一的项目主页、组织主页与成员目录，让优秀作品被看见。",
  },
  {
    title: "联盟评优",
    description: "以技术价值与联盟贡献为依据，开展年度优秀项目评选。",
  },
  {
    title: "技术交流",
    description: "组织线上分享与经验交流，减少重复造轮子，推动项目之间互相借鉴。",
  },
] as const;

export const UNITS = [
  {
    name: "联盟运营组",
    description: "维护官网与联盟秩序，组织公告、活动与日常沟通。",
  },
  {
    name: "成员审核组",
    description: "审核开发者认证、组织入驻与项目信息，维护展示平台的基本秩序。",
  },
  {
    name: "评奖评审组",
    description: "制定年度评优规则，组织评审，并对结果进行公示与答疑。",
  },
  {
    name: "技术交流组",
    description: "策划技术分享、圆桌与经验帖，促进成员之间的交流。",
  },
] as const;

export const MILESTONES = [
  {
    phase: "阶段一",
    title: "联盟发起",
    description: "多个开发者组织与独立开发者形成共识，确定联盟的方向与首批工作项。",
    state: "进行中",
  },
  {
    phase: "阶段二",
    title: "平台上线",
    description: "开放开发者认证、组织入驻与项目展示，建立公开的审核与状态规则。",
    state: "进行中",
  },
  {
    phase: "阶段三",
    title: "成员入驻",
    description: "邀请更多开发者与组织加入，持续完善项目目录与联盟协作方式。",
    state: "进行中",
  },
  {
    phase: "阶段四",
    title: "首届评优",
    description: "启动年度优秀项目评选，记录这一年的联盟作品与贡献者。",
    state: "待启动",
  },
] as const;

export const AWARD_CATEGORIES = [
  { title: "年度优秀启动器工具", description: "面向游戏或服务器场景的第三方启动器与开服工具。" },
  { title: "年度优秀服务器管理工具", description: "面板、运维、迁移、监控等服务端周边工具。" },
  { title: "年度优秀衍生资源 / 整合包", description: "材质、模组、地图、整合包及其制作管线。" },
  { title: "年度联盟贡献者", description: "在项目、文档、答疑或联盟活动中有持续贡献的个人。" },
  { title: "年度新锐开发者", description: "首次公开发布作品、展现出清晰技术方向的开发者。" },
] as const;

export const AWARD_FLOW = [
  "报名：联盟成员提交项目资料与自述。",
  "初审：审核组核验项目合规性与材料完整性。",
  "公示：入围项目在官网展示，接受联盟反馈。",
  "评审：评审组按技术实现、联盟价值与完成度打分。",
  "公示结果：颁发电子证书与「MCDA 年度优秀项目」标识。",
] as const;

export const AWARD_PRINCIPLES = [
  "不收费、不搞商业排名，不接受以赞助换取奖项。",
  "评奖属于联盟自发活动，结果会公开并接受质询。",
] as const;

export const JOIN_PATHS = [
  {
    title: "个人开发者",
    description:
      "注册账号并申请开发者认证；通过后可以发布个人项目、申请创建组织，参与联盟活动与年度评优。",
    action: "注册并申请认证",
    href: "/register",
  },
  {
    title: "技术组织 / 团队",
    description:
      "由已认证开发者发起组织申请，审核通过后组织主页公开；可以邀请其他开发者加入并以组织身份发布项目。",
    action: "创建组织",
    href: "/dashboard/organizations/new",
  },
  {
    title: "观察者 / 贡献者",
    description:
      "暂时没有项目也可以注册账号、浏览联盟项目、在讨论中提出意见；后续可随时申请认证。",
    action: "先注册账号",
    href: "/register",
  },
] as const;

export const JOIN_STEPS = [
  { title: "注册账号", description: "使用邮箱注册并完成邮箱确认。" },
  { title: "申请开发者认证", description: "填写项目方向与代表作品，等待管理员审核。" },
  { title: "创建或加入组织", description: "认证通过后可申请创建组织，或接受其他组织的邀请。" },
  { title: "发布项目", description: "补齐项目必填信息与法务链接，提交后进入展示目录。" },
] as const;

export const ENTRY_CARDS = [
  {
    type: "game-launcher",
    title: "第三方启动器（游戏）",
    description: "版本隔离、资源包与整合包管理。",
  },
  {
    type: "server-launcher",
    title: "第三方启动器（服务器）",
    description: "开服脚手架、服务端下载与部署。",
  },
  {
    type: "panel",
    title: "面板",
    description: "Web 服管面板与服务端控制台。",
  },
  {
    type: "resource-pack",
    title: "材质包",
    description: "材质、光影与资源包分发。",
  },
  {
    type: "component",
    title: "组件",
    description: "模组、插件、行为包与数据包。",
  },
  {
    type: "utility",
    title: "辅助软件",
    description: "账号、存档、日志、翻译等周边工具。",
  },
] as const;

export const HOME_HIGHLIGHTS = [
  "连接开发者与组织",
  "统一的项目与组织目录",
  "公开透明的联盟评优",
  "持续的技术交流",
] as const;
