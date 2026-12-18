"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Cache Components는 페이지를 떠나도 화면 상태를 숨긴 채 보존한다.
 * 비밀번호나 이미 등록한 글이 폼에 다시 나타나지 않도록 떠날 때 비운다.
 */
export function useResetOnHide() {
  const ref = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    const form = ref.current;
    return () => form?.reset();
  }, []);
  return ref;
}
