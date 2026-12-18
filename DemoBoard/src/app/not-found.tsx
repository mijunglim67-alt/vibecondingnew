import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid justify-items-center gap-4 py-16">
      <h1 className="text-xl font-semibold">페이지를 찾을 수 없습니다</h1>
      <p className="text-sm text-muted-foreground">
        삭제되었거나 주소가 잘못되었습니다.
      </p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        목록으로
      </Link>
    </div>
  );
}
