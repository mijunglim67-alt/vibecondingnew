"use client";

import { useActionState } from "react";
import { createComment } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { COMMENT_MAX } from "@/lib/limits";

export function CommentForm({ postId }: { postId: number }) {
  const [state, action, pending] = useActionState(createComment, null);

  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="postId" value={postId} />
      <Textarea
        name="content"
        aria-label="댓글"
        placeholder="댓글을 입력해 주세요."
        required
        maxLength={COMMENT_MAX}
      />
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-end">
        {pending ? "등록 중…" : "댓글 등록"}
      </Button>
    </form>
  );
}
