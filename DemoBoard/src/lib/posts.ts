import "server-only";
import { connection } from "next/server";
import { sql } from "./db";

export const PAGE_SIZE = 10;

export type PostSummary = {
  id: number;
  title: string;
  username: string;
  created_at: Date;
  comment_count: number;
};

export type Post = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  username: string;
  created_at: Date;
  updated_at: Date | null;
};

export type Comment = {
  id: number;
  user_id: number;
  content: string;
  username: string;
  created_at: Date;
};

// connection(): 빌드 때 미리 렌더링되지 않고 항상 요청 시점에 조회하도록 명시한다.

export async function listPosts(query: string, requestedPage: number) {
  await connection();
  const pattern = `%${query.replaceAll("\0", "").replace(/[\\%_]/g, "\\$&")}%`;

  const [{ total }] = await sql<{ total: number }>`
    SELECT COUNT(*)::int AS total FROM posts
     WHERE title ILIKE ${pattern} OR content ILIKE ${pattern}`;

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), pageCount);

  const posts = await sql<PostSummary>`
    SELECT p.id, p.title, p.created_at, u.username,
           (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.id) AS comment_count
      FROM posts p JOIN users u ON u.id = p.user_id
     WHERE p.title ILIKE ${pattern} OR p.content ILIKE ${pattern}
     ORDER BY p.id DESC
     LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`;

  return { posts, total, page, pageCount };
}

export async function getPost(id: string): Promise<Post | null> {
  await connection();
  if (!/^\d{1,9}$/.test(id)) return null;
  const [row] = await sql<Post>`
    SELECT p.*, u.username
      FROM posts p JOIN users u ON u.id = p.user_id
     WHERE p.id = ${Number(id)}`;
  return row ?? null;
}

export async function listComments(postId: number): Promise<Comment[]> {
  await connection();
  return sql<Comment>`
    SELECT c.id, c.user_id, c.content, c.created_at, u.username
      FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.post_id = ${postId}
     ORDER BY c.id`;
}
