"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { createPost, updatePost } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useResetOnHide } from "@/components/use-reset-on-hide";
import { CONTENT_MAX, TITLE_MAX } from "@/lib/limits";

type Props = { post?: { id: number; title: string; content: string } };

export function PostForm({ post }: Props) {
  const [state, action, pending] = useActionState(
    post ? updatePost : createPost,
    null,
  );
  const formRef = useResetOnHide();

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={(event) => {
        // 오류가 나도 작성 중인 글이 지워지지 않도록 직접 제출한다.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-5"
    >
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="grid gap-2">
        <Label htmlFor="title">제목</Label>
        <Input
          id="title"
          name="title"
          defaultValue={post?.title}
          required
          maxLength={TITLE_MAX}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="content">내용</Label>
        <Textarea
          id="content"
          name="content"
          defaultValue={post?.content}
          required
          maxLength={CONTENT_MAX}
          className="min-h-64"
        />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Link
          href={post ? `/posts/${post.id}` : "/"}
          className={buttonVariants({ variant: "outline" })}
        >
          취소
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : post ? "수정하기" : "등록하기"}
        </Button>
      </div>
    </form>
  );
}
