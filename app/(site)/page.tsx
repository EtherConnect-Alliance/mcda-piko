import Link from "next/link";
import {
  RiArrowRightLine,
  RiCheckLine,
} from "@remixicon/react";

import { ButtonLink } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import { PostCard } from "@/components/blog/post-card";
import { ProjectCard } from "@/components/projects/project-card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section";
import { ENTRY_CARDS, HOME_HIGHLIGHTS } from "@/content/site";
import { getLatestPosts } from "@/lib/queries/posts";
import { getFeaturedProjects } from "@/lib/queries/projects";

export default async function HomePage() {
  const [featured, posts] = await Promise.all([
    getFeaturedProjects(6),
    getLatestPosts(3),
  ]);

  return (
    <div className="flex flex-col">
      <section className="border-b border-separator-border bg-background-primary-default">
        <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-12 text-center sm:px-6 sm:pb-16 sm:pt-16">
          <Chip variant="caption" color="blue">Minecraft 开发者联盟</Chip>
          <h1 className="mx-auto mt-5 max-w-5xl whitespace-nowrap text-title-2-semibold leading-tight tracking-tight text-text-primary sm:text-display-3-semibold">
            联合开发者，让作品被看见
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-body-regular leading-relaxed text-text-secondary sm:text-headline-regular">
            MCDA 汇聚《Minecraft》开发者与技术组织，展示优秀项目、促进技术交流，让创作更容易被发现与使用。
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/projects" trailingIcon={RiArrowRightLine}>
              浏览联盟项目
            </ButtonLink>
            <ButtonLink href="/join" variant="secondary">
              加入联盟
            </ButtonLink>
          </div>

          <ul className="mx-auto mt-6 flex max-w-4xl flex-wrap justify-center gap-x-6 gap-y-3">
            {HOME_HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 text-body-2-regular text-text-secondary"
              >
                <RiCheckLine className="size-4 shrink-0 text-accent-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>

        </div>
      </section>

      {/* Entry by type */}
      <section className="mx-auto w-full max-w-7xl px-6 py-16 sm:py-20">
        <SectionHeading
          eyebrow="Ecosystem"
          title="按方向浏览项目"
          description="从启动器、服务端工具到资源与辅助软件，按使用场景发现联盟作品。"
          action={
            <ButtonLink href="/projects" variant="secondary" size="small">
              查看全部项目
            </ButtonLink>
          }
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ENTRY_CARDS.map((entry) => (
            <Link
              key={entry.type}
              href={`/projects?type=${entry.type}`}
              className="group rounded-3xl border border-border-button-default bg-background-primary-default p-5 transition-colors hover:border-border-button-hover hover:shadow-card"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-title-3-semibold text-text-primary">{entry.title}</h3>
                <RiArrowRightLine
                  className="size-4 text-foreground-icon-tertiary transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </div>
              <p className="mt-2 text-body-2-regular text-text-secondary">{entry.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured projects */}
      <section className="border-y border-separator-border bg-background-secondary-default">
        <div className="mx-auto w-full max-w-7xl px-6 py-16 sm:py-20">
          <SectionHeading
            eyebrow="Projects"
            title="联盟项目"
            description="浏览联盟开发者打造的工具与资源，了解项目方向、进展和团队。"
            action={
              <ButtonLink href="/projects" variant="secondary" size="small">
                进入项目目录
              </ButtonLink>
            }
          />
          {featured.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <EmptyState
                title="还没有公开项目"
                description="认证开发者可以发布作品，让更多玩家与同行了解你的项目。"
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <ButtonLink href="/register">成为开发者</ButtonLink>
                    <ButtonLink href="/projects" variant="secondary">
                      浏览项目
                    </ButtonLink>
                  </div>
                }
              />
            </div>
          )}
        </div>
      </section>

      {/* Latest posts */}
      <section className="mx-auto w-full max-w-7xl px-6 py-16 sm:py-20">
        <SectionHeading
          eyebrow="News"
          title="联盟动态"
          description="成员故事、项目更新与联盟活动。"
          action={
            <ButtonLink href="/blog" variant="secondary" size="small">
              全部动态
            </ButtonLink>
          }
        />
        {posts.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-border-button-default p-6 text-body-2-regular text-text-tertiary">
            联盟动态正在持续更新，稍后可在这里了解项目进展与活动信息。
          </p>
        )}
      </section>

      {/* Join CTA */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-20">
        <div className="overflow-hidden rounded-3xl border border-accent-600 bg-accent-600 px-6 py-10 text-text-white sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-caption-1-semibold uppercase tracking-wide text-accent-200">
                加入联盟
              </p>
              <h2 className="mt-2 text-title-1-semibold">让你的项目被更多人发现</h2>
              <p className="mt-2 text-body-regular leading-relaxed text-accent-100">
                加入开发者联盟，展示作品、交流实践，并参与联盟活动与年度评优。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/register" variant="secondary">
                注册账号
              </ButtonLink>
              <ButtonLink
                href="/join"
                variant="ghost"
                className="bg-accent-700 text-text-white hover:bg-accent-800"
              >
                了解加入流程
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
