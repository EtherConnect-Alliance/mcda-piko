import type { Metadata } from "next";
import { RiArrowRightLine, RiCheckLine } from "@remixicon/react";

import { ButtonLink } from "@/components/base/buttons/button";
import { PageHeader, SectionHeading } from "@/components/ui/section";
import { JOIN_PATHS, JOIN_STEPS } from "@/content/site";
import { getSiteSettings } from "@/lib/queries/settings";

export const metadata: Metadata = {
  title: "加入联盟",
  description: "个人开发者、技术组织与观察者加入 MCDA 的路径与步骤。",
};

const RED_LINES = [
  "不传播游戏本体、破解或绕过正版验证的内容",
  "不冒充官方或以联盟名义误导用户",
  "尊重其他开发者、项目与联盟讨论",
];

export default async function JoinPage() {
  const settings = await getSiteSettings();

  return (
    <div>
      <PageHeader
        eyebrow="Join"
        title="加入 MCDA 联盟"
        description="无论你已经有作品，还是只想先看看，都可以从注册账号开始。"
        actions={
          settings.join_open ? (
            <ButtonLink href="/register" size="small">
              注册账号
            </ButtonLink>
          ) : (
            <span className="text-body-2-regular text-text-tertiary">本期入驻暂未开放</span>
          )
        }
      />

      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="grid gap-4 lg:grid-cols-3">
          {JOIN_PATHS.map((path) => (
            <div
              key={path.title}
              className="flex h-full flex-col rounded-3xl border border-border-button-default bg-background-primary-default p-6"
            >
              <h2 className="text-title-2-semibold text-text-primary">{path.title}</h2>
              <p className="mt-2 flex-1 text-body-2-regular leading-relaxed text-text-secondary">
                {path.description}
              </p>
              <ButtonLink href={path.href} variant="secondary" size="small" className="mt-5 self-start">
                {path.action}
              </ButtonLink>
            </div>
          ))}
        </div>

        <section className="mt-14">
          <SectionHeading eyebrow="How it works" title="加入流程" description="全部流程在站内完成，进度可在控制台查看。" />
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {JOIN_STEPS.map((step, index) => (
              <li
                key={step.title}
                className="rounded-2xl border border-border-button-default bg-background-primary-default p-5"
              >
                <span className="text-caption-1-semibold text-accent-500">0{index + 1}</span>
                <p className="mt-1 text-body-medium text-text-primary">{step.title}</p>
                <p className="mt-1 text-caption-1-regular leading-relaxed text-text-secondary">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-6">
            <h2 className="text-title-2-semibold text-text-primary">基本要求</h2>
            <ul className="mt-4 space-y-3">
              {[
                "项目为《Minecraft》第三方工具、资源或管理程序，可审计或开源更佳",
                "不包含盗版游戏本体、破解验证、绕过正版授权或恶意代码",
                "接受联盟的展示规则，项目责任由所有者承担",
                "愿意参与联盟交流，尊重不同的实现与意见",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-body-2-regular leading-relaxed text-text-secondary">
                  <RiCheckLine className="mt-0.5 size-4 shrink-0 text-accent-500" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-status-rose-text/25 bg-background-primary-default p-6">
            <h2 className="text-title-2-semibold text-text-primary">红线</h2>
            <ul className="mt-4 space-y-3">
              {RED_LINES.map((item) => (
                <li key={item} className="flex items-start gap-2 text-body-2-regular leading-relaxed text-text-secondary">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-status-rose-text" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-6">
          <div>
            <h2 className="text-title-3-semibold text-text-primary">准备好开始了吗？</h2>
            <p className="mt-1 text-body-2-regular text-text-secondary">
              注册后先申请开发者认证，通过即可发布项目、创建组织。
            </p>
          </div>
          <ButtonLink href="/register" trailingIcon={RiArrowRightLine}>
            注册账号
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
