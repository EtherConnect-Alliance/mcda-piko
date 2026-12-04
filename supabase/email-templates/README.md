# MCDA · Supabase Auth 邮件模板

一套 6 封、可直接粘贴到 Supabase Auth 的中文品牌邮件。全部是完整的 HTML 文档，不是片段；样式以内联为主，包含 600px 桌面布局、移动端断点、Outlook VML 按钮和纯文本降级链接。

设计语气：联盟官方、克制、清楚。验证码始终是主角，链接是辅助路径。

## 文件

| Supabase 模板 | Dashboard 名称 | 文件 | 建议主题 |
| --- | --- | --- | --- |
| Confirm sign up | Confirm sign up | [`confirm-signup.html`](./confirm-signup.html) | 确认你的邮箱，完成 MCDA 注册 |
| Invite user | Invite user | [`invite-user.html`](./invite-user.html) | 邀请你加入 MCDA |
| Magic link or OTP | Magic link or OTP | [`magic-link.html`](./magic-link.html) | 你的 MCDA 登录验证码 |
| Change email address | Change email address | [`change-email.html`](./change-email.html) | 确认你的新邮箱 · MCDA |
| Reset password | Reset password | [`reset-password.html`](./reset-password.html) | 重置你的 MCDA 密码 |
| Reauthentication | Reauthentication | [`reauthentication.html`](./reauthentication.html) | MCDA 安全验证码 |

[`subjects.json`](./subjects.json) 是同一份主题的机器可读清单，方便以后写 Management API 同步脚本；不使用脚本时可以忽略。

Supabase 的 **Magic link or OTP** 模板同时服务「魔法链接」和「一次性验证码」两种登录方式。本模板保留了两条路径：按钮一键登录，验证码也可以手动输入。

## 快速使用

1. 打开 Supabase Dashboard → **Authentication** → **Emails**。
2. 选择上表对应的模板。
3. 把「建议主题」填入 Subject。
4. 把对应 `.html` 的**完整内容**粘贴到 Message body，保存。
5. 用 **Send test email** 或真实流程各触发一次，确认验证码、按钮、页脚和 Logo 都正常。

> 每封模板都是独立文件。不要只复制 `<body>` 内部的内容，否则 `<head>` 里的移动端样式和 Outlook 条件注释会丢失。

### Site URL

这些模板使用 `{{ .SiteURL }}` 拼接 Logo 和站内链接。Supabase 的 **Site URL** 必须设置成正式域名，并且**不要以 `/` 结尾**：

```text
https://www.mcda.cn
```

如果写成 `https://www.mcda.cn/`，Logo 地址会变成 `//mcda-icon/...`，部分邮件客户端会加载失败。

同时在 **Authentication → URL Configuration → Redirect URLs** 中加入：

```text
https://www.mcda.cn/auth/callback
https://www.mcda.cn/auth/confirm
http://localhost:3000/auth/callback
http://localhost:3000/auth/confirm
```

`/auth/callback` 是现有的 PKCE 回调；`/auth/confirm` 是本套模板使用的 `token_hash` 服务端确认入口。

## 变量与链接

每封模板都包含 `{{ .Token }}`，位置在验证码面板中央。Supabase 会把它渲染成一次性 OTP；不要把它改成图片，否则用户无法复制。

| 变量 | 用在哪里 | 说明 |
| --- | --- | --- |
| `{{ .Token }}` | 全部 6 封 | 一次性验证码，用户输入到 MCDA 的 OTP 字段 |
| `{{ .TokenHash }}` | 前 5 封的按钮/降级链接 | 用于构建 `/auth/confirm` 链接 |
| `{{ .Email }}` | 全部 6 封 | 当前账号邮箱；Change email 模板中是旧邮箱 |
| `{{ .NewEmail }}` | Change email | 待确认的新邮箱 |
| `{{ .SiteURL }}` | 全部 6 封 | Logo、官网、账号安全、按钮链接的基地址 |

本套模板**没有**使用 `{{ .ConfirmationURL }}`，而是用 `{{ .TokenHash }}` 指向站内的 `/auth/confirm`：

```text
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/complete-profile
```

这样做的原因：

- 服务端 `verifyOtp` 会把会话写入 Cookie，适合 Next.js SSR。
- 不依赖发起请求的浏览器里保存的 PKCE verifier，跨设备打开更稳。
- `next` 可以精确控制确认后落到哪个页面。

如果你更想用 Supabase 默认的确认地址，把 `href` 换成 `{{ .ConfirmationURL }}`，并删除 `type` / `next` 参数即可；但需要确保 Redirect URL 允许列表包含最终回跳地址。

### 链接矩阵

| 模板 | `type` | `next` | 按钮 |
| --- | --- | --- | --- |
| Confirm sign up | `signup` | `/complete-profile` | 确认邮箱 |
| Invite user | `invite` | `/complete-profile` | 接受邀请 |
| Magic link or OTP | `magiclink` | `/dashboard` | 一键登录 |
| Change email address | `email_change` | `/dashboard/account` | 确认新邮箱 |
| Reset password | `recovery` | `/reset-password` | 设置新密码 |
| Reauthentication | — | — | 无按钮，仅 OTP |

这些 `type` 都已在 [`app/auth/confirm/route.ts`](../../app/auth/confirm/route.ts) 的 `OTP_TYPES` 中支持。如果以后修改了这个路由或页面路径，记得同步模板里的 `next`。

## 品牌

| 用途 | 值 |
| --- | --- |
| 品牌亮蓝 / 顶部色带 | `#366EFA` |
| 主按钮 / 链接 | `#2F63E8` |
| 标题墨色 | `#0B1220` |
| 正文 | `#475467` |
| 次级文字 | `#667085` |
| 页面底色 | `#F4F6FA` |
| 验证码面板 | `#F5F8FF` |
| 分隔线 / 卡片边框 | `#E4E9F2` |

Logo 使用站点已有的 [`public/mcda-icon/mcda-icon-blue.png`](../../public/mcda-icon/mcda-icon-blue.png)，通过 `{{ .SiteURL }}/mcda-icon/mcda-icon-blue.png` 引用。上线前确认这个地址可以匿名访问，并且返回 `image/png`。

字体以 Inter 为西文首选，中文回退到 PingFang SC / 微软雅黑 / 系统无衬线字体。邮件客户端不会下载 Web Font，这是预期行为。

## OTP 与重认证

用户输入验证码后，按模板类型调用对应的 Supabase 方法：

```ts
// Confirm sign up
await supabase.auth.verifyOtp({ email, token, type: "signup" });

// Invite user
await supabase.auth.verifyOtp({ email, token, type: "invite" });

// Magic link or OTP
await supabase.auth.verifyOtp({ email, token, type: "magiclink" });

// Change email address
await supabase.auth.verifyOtp({ email, token, type: "email_change" });

// Reset password
await supabase.auth.verifyOtp({ email, token, type: "recovery" });
```

Reauthentication 不是 `verifyOtp` 流程。先发送 nonce，再把用户输入的 OTP 作为 `nonce` 传给 `updateUser`：

```ts
await supabase.auth.reauthenticate();

// 用户输入邮件里的 {{ .Token }} 后
await supabase.auth.updateUser({
  nonce: tokenFromEmail,
  password: newPassword,
});
```

### 邮件预取

部分企业邮箱安全网关会预取邮件里的链接，消耗掉一次性 token。本套模板把 OTP 放在最显眼的位置，用户仍可直接输入验证码；但预取仍可能让 token 失效。

如果目标用户大量使用 Outlook / Microsoft Defender for Office 365，建议：

- 保留 OTP，弱化或删除按钮和「在浏览器中打开安全链接」；
- 或者把按钮指向自己的确认页，把 `{{ .ConfirmationURL }}` 作为参数传给页面，由用户二次点击后再验证。

Supabase 的说明：[Email prefetching](https://supabase.com/docs/guides/auth/auth-email-templates#email-prefetching)。

## 上线检查

- [ ] Site URL 是 `https://www.mcda.cn`，末尾没有 `/`。
- [ ] Logo URL 在无登录状态下可访问，返回 PNG。
- [ ] Supabase 已配置 Custom SMTP，From name 为 `MCDA`，Reply-to 指向可收信的邮箱。
- [ ] SPF、DKIM、DMARC 通过；邮件没有进垃圾箱。
- [ ] 6 封邮件各触发一次，验证码和链接都只能使用一次。
- [ ] 5 个带链接的模板确认 `type` 与 `next` 正确，确认后落到预期页面。
- [ ] Reauthentication 的 OTP 能作为 `nonce` 完成密码更新。
- [ ] Gmail 网页版、Gmail iOS、Outlook 桌面/网页、Apple Mail 各看一遍。
- [ ] 390px 宽度下没有横向滚动，验证码和按钮不溢出。
- [ ] 关闭邮件服务商的 link tracking；重写后的链接会失效。
- [ ] 不要把验证码放进 Subject；本套模板的主题都不包含 `{{ .Token }}`。

## 设计说明

- **浅色优先**：没有写 `prefers-color-scheme: dark`。深色客户端自动反色时，白卡、深色字和蓝色按钮仍能保持层次；强行写半套深色样式反而容易在 Gmail / Outlook 中出现局部反色。
- **600px 卡片 + 32px 内边距**：桌面阅读宽度约 536px，接近站点表单卡片的比例。
- **验证码 36px 等宽字体**：`letter-spacing` 只影响视觉，不影响复制；移动端降到 30px。
- **Outlook 按钮**：非 MSO 客户端用圆角 `<a>`，Outlook 用 VML `roundrect`，避免按钮变成一条纯文字链接。
- **颜色只用品牌蓝 + 中性色**：不引入绿色、紫色等第二强调色，保证六封邮件看起来属于同一套系统。
- **页脚法务**：保留 Minecraft 商标与联盟独立性声明，和站点文案一致。

## 需要一起改的地方

如果下面任何一项发生变化，请同步修改模板：

- `app/auth/confirm/route.ts` 支持的类型或 `next` 逻辑；
- `/complete-profile`、`/dashboard`、`/dashboard/account`、`/reset-password` 路由；
- 站点 Logo 路径或 `SITE.contactEmail`；
- 品牌主色或按钮渐变。

模板本身是独立 HTML，直接用编辑器改即可；没有构建步骤。
