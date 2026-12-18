import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PostForm } from "@/components/post-form";
import { requireUser } from "@/lib/auth";
import { getPost } from "@/lib/posts";

export const metadata: Metadata = { title: "글 수정" };

type Props = PageProps<"/posts/[id]/edit">;

async function EditPost({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const user = await requireUser();
  const post = await getPost(id);
  if (!post) notFound();
  if (post.user_id !== user.id) redirect(`/posts/${post.id}`);

  return (
    <PostForm
      key={`${post.id}-${post.updated_at?.getTime()}`}
      post={{ id: post.id, title: post.title, content: post.content }}
    />
  );
}

export default function EditPostPage({ params }: Props) {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">글 수정</h1>
      <Suspense fallback={<Loading />}>
        <EditPost params={params} />
      </Suspense>
    </>
  );
}
