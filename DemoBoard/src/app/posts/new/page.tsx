import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PostForm } from "@/components/post-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "글쓰기" };

async function NewPost() {
  await requireUser();
  return <PostForm />;
}

export default function NewPostPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">글쓰기</h1>
      <Suspense fallback={<Loading />}>
        <NewPost />
      </Suspense>
    </>
  );
}
