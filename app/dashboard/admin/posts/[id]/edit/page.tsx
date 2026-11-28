import { notFound } from "next/navigation";

import { PostForm } from "@/components/dashboard/post-form";
import { requireAdmin } from "@/lib/auth";
import { getPostById } from "@/lib/queries/posts";

type Params = { id: string };

export default async function EditPostPage({ params }: { params: Promise<Params> }) {
  await requireAdmin();
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">编辑公告</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">{post.title}</p>
      </div>
      <PostForm post={post} />
    </div>
  );
}
