import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
          로그인
        </Link>
        <Link href="/signup" className={buttonVariants()}>
          회원가입
        </Link>
      </>
    );
  }

  return (
    <>
      <span className="truncate text-sm">
        <strong className="font-medium">{user.username}</strong>님
      </span>
      <form action={logout}>
        <Button type="submit" variant="outline">
          로그아웃
        </Button>
      </form>
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          DemoBoard
        </Link>
        <nav className="flex min-w-0 items-center gap-2">
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
