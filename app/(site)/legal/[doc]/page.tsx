import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/markdown/markdown";
import { PageHeader } from "@/components/ui/section";
import { LEGAL_DOCS, getLegalDoc, type LegalDocKey } from "@/content/legal";
import { formatDate } from "@/lib/format";

type Params = { doc: string };

export function generateStaticParams() {
  return (Object.keys(LEGAL_DOCS) as LegalDocKey[]).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { doc } = await params;
  const legal = getLegalDoc(doc);
  if (!legal) return { title: "文档未找到" };
  return { title: legal.title };
}

export default async function LegalPage({ params }: { params: Promise<Params> }) {
  const { doc } = await params;
  const legal = getLegalDoc(doc);
  if (!legal) notFound();

  return (
    <div>
      <PageHeader
        eyebrow="Legal"
        title={legal.title}
        description={`最近更新：${formatDate(legal.updatedAt)}`}
      />
      <div className="mx-auto max-w-3xl px-6 py-10">
        <article className="rounded-3xl border border-border-button-default bg-background-primary-default p-6 sm:p-8">
          <Markdown>{legal.body}</Markdown>
        </article>
      </div>
    </div>
  );
}
