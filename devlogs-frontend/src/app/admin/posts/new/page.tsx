import { Suspense } from "react";
import PostEditorPage from "@/components/admin/PostEditorPage";
import { LoadingState } from "@/components/admin/ResourceState";

export default function NewPostPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading editor..." />}>
      <PostEditorPage mode="create" />
    </Suspense>
  );
}
