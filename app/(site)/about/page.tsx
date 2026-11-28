import type { Metadata } from "next";
import { RiArrowRightLine, RiCheckLine } from "@remixicon/react";

import { ButtonLink } from "@/components/base/buttons/button";
import { PageHeader, SectionHeading } from "@/components/ui/section";
import { DO_CARDS, MILESTONES, UNITS, VALUE_CARDS } from "@/content/site";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "关于我们",
  description: "MCDA 是一个由《Minecraft》第三方开发者与组织联合发起的联盟。",
};

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        eyebrow="About MCDA"
        title="关于Minecraft中国开发者联盟"
        description={SITE.subline}
        actions={
          <ButtonLink href="/join" size="small" trailingIcon={RiArrowRightLine}>
            加入联盟
          </ButtonLink>
        }
        meta={
          <span className="text-caption-1-regular text-text-tertiary">
            {SITE.nameEn} · {SITE.nameZh}
          </span>
        }
      />

      <div className="mx-auto max-w-7xl px-6 py-12 sm:py-16">
        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-title-2-semibold text-text-primary">我们是谁</h2>
            <div className="mt-4 space-y-3 text-body-regular leading-relaxed text-text-secondary">
              <p>
                我们把做《Minecraft》第三方启动器、服务端工具、面板、材质与组件的开发者聚在一起，
                让独立开发者和技术组织之间更容易认识、交流与合作。
              </p>
              <p>
                联盟为成员提供统一的项目主页、组织主页与成员目录，并组织年度优秀项目评选，
                让认真做作品的人被更多人看见。
              </p>
              <p>
                我们相信，好的联盟不是替开发者做产品，而是让开发者更容易被找到、被理解、被支持。
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-6">
            <h2 className="text-title-3-semibold text-text-primary">我们的使命</h2>
            <p className="mt-3 text-display-4-semibold leading-tight text-text-primary">
              连接开发者，让作品被看见。
            </p>
            <p className="mt-3 text-body-2-regular leading-relaxed text-text-secondary">
              让独立开发者与组织联合起来，让优秀的工具与作品被使用、被认可，
              让联盟里的经验、文档与协作方式持续沉淀。
            </p>
            <ul className="mt-5 space-y-2">
              {["连接开发者与组织", "展示项目与团队", "组织公开的联盟评优", "推动持续的技术交流"].map(
                (item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-body-2-regular text-text-secondary"
                  >
                    <RiCheckLine className="mt-0.5 size-4 shrink-0 text-accent-500" aria-hidden />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>
        </section>

        <section className="mt-16">
          <SectionHeading
            eyebrow="Values"
            title="价值观"
            description="四条原则决定我们如何对待成员、项目与联盟讨论。"
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_CARDS.map((value) => (
              <div
                key={value.title}
                className="rounded-3xl border border-border-button-default bg-background-primary-default p-5"
              >
                <h3 className="text-title-3-semibold text-text-primary">{value.title}</h3>
                <p className="mt-2 text-body-2-regular leading-relaxed text-text-secondary">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16">
          <SectionHeading
            eyebrow="What we do"
            title="我们在做什么"
            description="联盟的工作围绕开发者、作品与交流展开。"
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {DO_CARDS.map((item) => (
              <div
                key={item.title}
                className="rounded-3xl border border-border-button-default bg-background-primary-default p-5"
              >
                <h3 className="text-title-3-semibold text-text-primary">{item.title}</h3>
                <p className="mt-2 text-body-2-regular leading-relaxed text-text-secondary">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16">
          <SectionHeading
            eyebrow="Team"
            title="联盟分工"
            description="当前采用轻量化的分工，成员可以同时承担多个角色。"
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UNITS.map((unit) => (
              <div
                key={unit.name}
                className="rounded-3xl border border-border-button-default bg-background-primary-default p-5"
              >
                <h3 className="text-title-3-semibold text-text-primary">{unit.name}</h3>
                <p className="mt-2 text-body-2-regular leading-relaxed text-text-secondary">
                  {unit.description}
                </p>
              </div>
            ))}
          </div>
        </section>


        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-6">
          <div>
            <h2 className="text-title-3-semibold text-text-primary">加入我们</h2>
            <p className="mt-1 text-body-2-regular text-text-secondary">
              注册账号并申请开发者认证，发布作品或创建组织。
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
