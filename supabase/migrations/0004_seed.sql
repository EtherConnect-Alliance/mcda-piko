-- Default taxonomy and site settings. Idempotent: administrator edits are not
-- overwritten when the migration is re-run after the initial setup.

insert into public.project_types (key, label, description, sort) values
  ('game-launcher', '第三方启动器（游戏）', '启动、版本隔离、资源包与整合包管理', 70),
  ('server-launcher', '第三方启动器（服务器）', '开服脚手架、服务端下载与部署', 60),
  ('utility', '辅助软件', '账号、存档、日志、翻译等周边工具', 50),
  ('other-software', '其他软件', '不属于以上分类的软件项目', 40),
  ('panel', '面板', 'Web 服管面板与服务端控制台', 30),
  ('resource-pack', '材质包', '材质、光影与资源包分发', 20),
  ('component', '组件', '模组、插件、行为包、数据包等', 10)
on conflict (key) do nothing;

insert into public.project_statuses
  (key, label, description, sort, tone, list_visible, detail_visibility, owner_settable)
values
  ('normal', '正常', '公开展示，可被搜索与浏览', 40, 'soft', true, 'public', true),
  ('hidden', '隐藏', '不对公众展示，仅项目所有者可见', 20, 'gray', false, 'owner', true),
  ('delisted', '下架', '从目录移除，详情页保留下架提示', 30, 'yellow', false, 'public', true),
  ('blocked', '屏蔽', '因违规被管理员屏蔽，仅所有者与管理员可见', 10, 'rose', false, 'admin', false),
  ('recommended', '推荐', '联盟推荐项目', 50, 'blue', true, 'public', false),
  ('excellent', '优秀项目', '年度评优入选项目', 60, 'lime', true, 'public', false)
on conflict (key) do nothing;

insert into public.site_settings (key, value) values
  ('stage', '"preparing"'::jsonb),
  ('announcement', '"MCDA 正在筹备中：欢迎开发者加入联盟；注册、组织与项目展示已开放。"'::jsonb),
  ('contact_email', '"mcda@mail.lingke.ink"'::jsonb),
  ('join_open', 'true'::jsonb)
on conflict (key) do nothing;
