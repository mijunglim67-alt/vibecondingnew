import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { listPosts } from "@/lib/posts";

function pageHref(page: number, query: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

async function Board({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const requestedPage = Number.parseInt(String(params.page), 10) || 1;
  const { posts, total, page, pageCount } = await listPosts(
    query,
    requestedPage,
  );

  return (
    <div className="grid gap-4">
      <Form action="/" className="flex gap-2">
        <Input
          key={query}
          name="q"
          type="search"
          defaultValue={query}
          aria-label="게시글 검색"
          placeholder="제목 또는 내용 검색"
          className="max-w-xs"
        />
        <Button type="submit" variant="outline">
          검색
        </Button>
      </Form>

      <p className="text-sm text-muted-foreground">
        {query ? `‘${query}’ 검색 결과 ${total}건` : `전체 ${total}건`}
      </p>

      {posts.length === 0 ? (
        <p className="rounded-lg border py-16 text-center text-sm text-muted-foreground">
          {query
            ? "검색 결과가 없습니다."
            : "아직 게시글이 없습니다. 첫 글을 작성해 보세요."}
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="hidden w-16 text-center sm:table-cell">
                  번호
                </TableHead>
                <TableHead>제목</TableHead>
                <TableHead className="w-28 sm:w-40">작성자</TableHead>
                <TableHead className="hidden w-48 sm:table-cell">
                  작성일
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="hidden text-center text-muted-foreground sm:table-cell">
                    {post.id}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/posts/${post.id}`}
                        className="truncate font-medium hover:underline"
                      >
                        {post.title}
                      </Link>
                      {post.comment_count > 0 && (
                        <Badge
                          variant="secondary"
                          aria-label={`댓글 ${post.comment_count}개`}
                        >
                          {post.comment_count}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="truncate">{post.username}</TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {formatDate(post.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pageCount > 1 && (
        <nav
          aria-label="페이지"
          className="flex items-center justify-center gap-3 text-sm"
        >
          {page > 1 && (
            <Link
              href={pageHref(page - 1, query)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              이전
            </Link>
          )}
          <span>
            {page} / {pageCount}
          </span>
          {page < pageCount && (
            <Link
              href={pageHref(page + 1, query)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              다음
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">게시판</h1>
        <Link href="/posts/new" className={buttonVariants()}>
          글쓰기
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <Board searchParams={searchParams} />
      </Suspense>
    </>
  );
}
