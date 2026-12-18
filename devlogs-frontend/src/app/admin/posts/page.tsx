import { Suspense } from "react";
import PostsTable from "@/components/admin/PostsTable";
import { LoadingState } from "@/components/admin/ResourceState";

export default function PostsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading articles..." />}>
      <PostsTable />
    </Suspense>
  );
}
