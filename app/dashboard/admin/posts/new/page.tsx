import { PostForm } from "@/components/dashboard/post-form";
import { requireAdmin } from "@/lib/auth";

export default async function NewPostPage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">发布公告或变更</h1>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          可以保存为草稿，确认后再发布。
        </p>
      </div>
      <PostForm />
    </div>
  );
}
