import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteComment, deletePost } from "@/app/actions";
import { CommentForm } from "@/components/comment-form";
import { DeleteButton } from "@/components/delete-button";
import { Loading } from "@/components/loading";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getPost, listComments } from "@/lib/posts";

type Props = PageProps<"/posts/[id]">;

async function PostDetail({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) notFound();

  const [user, comments] = await Promise.all([
    getCurrentUser(),
    listComments(post.id),
  ]);

  return (
    <>
      <article>
        <header className="border-b pb-4">
          <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">
            {post.title}
          </h1>
          <div className="mt-2 flex min-h-7 flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {post.username} · {formatDate(post.created_at)}
              {post.updated_at !== null && " (수정됨)"}
            </p>
            {user?.id === post.user_id && (
              <div className="flex gap-1">
                <Link
                  href={`/posts/${post.id}/edit`}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  수정
                </Link>
                <DeleteButton id={post.id} action={deletePost} />
              </div>
            )}
          </div>
        </header>
        <p className="min-h-40 py-6 leading-7 wrap-anywhere whitespace-pre-wrap">
          {post.content}
        </p>
      </article>

      <section className="grid gap-4 border-t pt-6">
        <h2 className="font-semibold">댓글 {comments.length}개</h2>
        {comments.length > 0 && (
          <ul className="divide-y">
            {comments.map((comment) => (
              <li key={comment.id} className="py-3">
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <p className="text-sm">
                    <span className="font-medium">{comment.username}</span>{" "}
                    <span className="text-muted-foreground">
                      {formatDate(comment.created_at)}
                    </span>
                  </p>
                  {user?.id === comment.user_id && (
                    <DeleteButton id={comment.id} action={deleteComment} />
                  )}
                </div>
                <p className="mt-1 text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
                  {comment.content}
                </p>
              </li>
            ))}
          </ul>
        )}
        {user ? (
          <CommentForm postId={post.id} />
        ) : (
          <p className="rounded-lg border py-6 text-center text-sm text-muted-foreground">
            댓글을 쓰려면{" "}
            <Link
              href="/login"
              className="text-foreground underline underline-offset-4"
            >
              로그인
            </Link>
            해 주세요.
          </p>
        )}
      </section>
    </>
  );
}

export default function PostPage({ params }: Props) {
  return (
    <>
      <Link
        href="/"
        className="mb-6 inline-block text-sm text-muted-foreground hover:text-foreground"
      >
        ← 목록으로
      </Link>
      <Suspense fallback={<Loading />}>
        <PostDetail params={params} />
      </Suspense>
    </>
  );
}
