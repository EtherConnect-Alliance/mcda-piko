import { notFound } from "next/navigation";

import { AwardForm } from "@/components/dashboard/award-form";
import { requireAdmin } from "@/lib/auth";
import { getAwardById } from "@/lib/queries/awards";

export default async function EditAwardPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const award = await getAwardById(id);
  if (!award) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">编辑评优</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">{award.name}</p>
      </div>
      <AwardForm award={award} />
    </div>
  );
}
