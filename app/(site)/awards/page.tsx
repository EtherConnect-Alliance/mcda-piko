import type { Metadata } from "next";
import { RiAwardLine } from "@remixicon/react";

import { AwardCard } from "@/components/awards/award-card";
import { ButtonLink } from "@/components/base/buttons/button";
import { PageHeader, SectionHeading } from "@/components/ui/section";
import { AWARD_CATEGORIES, AWARD_FLOW, AWARD_PRINCIPLES } from "@/content/site";
import { getPublicAwards } from "@/lib/queries/awards";

export const metadata: Metadata = {
  title: "年度评优",
  description: "MCDA 年度优秀项目与开发者评选的奖项、参评条件与流程说明。",
};

export default async function AwardsPage() {
  const awards = await getPublicAwards();

  return (
    <div>
      <PageHeader
        eyebrow="Awards"
        title="年度评优"
        description="以技术价值、联盟贡献与完成度为依据的联盟评选。不收费、不排名商业化。"
        actions={
          <ButtonLink href="/projects?review=certified" variant="secondary" size="small">
            查看联盟认证项目
          </ButtonLink>
        }
      />

      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex items-start gap-3 rounded-3xl border border-border-button-default bg-background-secondary-default p-5">
          <RiAwardLine className="mt-0.5 size-5 shrink-0 text-accent-500" aria-hidden />
          <p className="text-body-2-regular leading-relaxed text-text-secondary">
            MCDA 评奖属于联盟自发活动，结果会公开并接受联盟反馈。
            评优的报名与投票安排以管理员发布的状态为准。
          </p>
        </div>

        {awards.length > 0 ? (
          <section className="mt-12">
            <SectionHeading
              eyebrow="Current"
              title="当前评优"
              description="联盟正在筹备或进行中的评优活动。"
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {awards.map((award) => (
                <AwardCard key={award.id} award={award} />
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-12">
          <SectionHeading eyebrow="Categories" title="奖项分类" description="分类会随联盟项目类型变化调整。" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AWARD_CATEGORIES.map((category) => (
              <div
                key={category.title}
                className="rounded-3xl border border-border-button-default bg-background-primary-default p-5"
              >
                <h3 className="text-title-3-semibold text-text-primary">{category.title}</h3>
                <p className="mt-2 text-body-2-regular leading-relaxed text-text-secondary">
                  {category.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-6">
            <h2 className="text-title-2-semibold text-text-primary">评审流程</h2>
            <ol className="mt-4 space-y-3">
              {AWARD_FLOW.map((step, index) => (
                <li key={step} className="flex gap-3 text-body-2-regular leading-relaxed text-text-secondary">
                  <span className="text-caption-1-semibold text-accent-500">0{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-6">
            <h2 className="text-title-2-semibold text-text-primary">原则</h2>
            <ul className="mt-4 space-y-3 text-body-2-regular leading-relaxed text-text-secondary">
              {AWARD_PRINCIPLES.map((principle) => (
                <li key={principle} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-500" aria-hidden />
                  {principle}
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-2xl bg-background-secondary-default p-4 text-caption-1-regular leading-relaxed text-text-tertiary">
              评审关注技术实现、联盟价值与完成度，不设硬性门槛。
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
