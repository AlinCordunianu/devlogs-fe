import { Suspense } from "react";
import PostEditorPage from "@/components/admin/PostEditorPage";
import { LoadingState } from "@/components/admin/ResourceState";

export default function EditPostPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading article..." />}>
      <PostEditorPage mode="edit" />
    </Suspense>
  );
}
