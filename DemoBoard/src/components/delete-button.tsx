"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant="destructive" disabled={pending}>
      {pending ? "삭제 중…" : "정말 삭제"}
    </Button>
  );
}

/** 실수로 지우지 않도록 한 번 더 눌러야 삭제된다. */
export function DeleteButton({
  id,
  action,
}: {
  id: number;
  action: (formData: FormData) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
        삭제
      </Button>
    );
  }

  return (
    <form action={action} className="flex gap-1">
      <input type="hidden" name="id" value={id} />
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => setConfirming(false)}
      >
        취소
      </Button>
      <ConfirmButton />
    </form>
  );
}
