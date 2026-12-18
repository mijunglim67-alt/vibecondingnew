"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { login, signup } from "@/app/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useResetOnHide } from "@/components/use-reset-on-hide";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
} from "@/lib/limits";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const label = isSignup ? "회원가입" : "로그인";
  const [state, action, pending] = useActionState(
    isSignup ? signup : login,
    null,
  );
  const formRef = useResetOnHide();

  return (
    <Card className="mx-auto mt-8 w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">
          <h1>{label}</h1>
        </CardTitle>
        <CardDescription>
          {isSignup
            ? "아이디와 비밀번호만으로 가입할 수 있습니다."
            : "아이디와 비밀번호를 입력해 주세요."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          action={action}
          onSubmit={(event) => {
            // 오류가 나도 입력값이 지워지지 않도록 직접 제출한다.
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            startTransition(() => action(data));
          }}
          className="grid gap-4"
        >
          <div className="grid gap-2">
            <Label htmlFor="username">아이디</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              required
              minLength={isSignup ? USERNAME_MIN : undefined}
              maxLength={USERNAME_MAX}
            />
            {isSignup && (
              <p className="text-xs text-muted-foreground">
                영문, 숫자, 밑줄(_) {USERNAME_MIN}~{USERNAME_MAX}자
              </p>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">비밀번호</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={isSignup ? PASSWORD_MIN : undefined}
              maxLength={PASSWORD_MAX}
            />
            {isSignup && (
              <p className="text-xs text-muted-foreground">
                {PASSWORD_MIN}자 이상
              </p>
            )}
          </div>
          {state?.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "처리 중…" : label}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {isSignup ? "이미 계정이 있으신가요?" : "아직 계정이 없으신가요?"}{" "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="text-foreground underline underline-offset-4"
          >
            {isSignup ? "로그인" : "회원가입"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
