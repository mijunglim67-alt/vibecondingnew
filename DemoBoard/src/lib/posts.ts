import "server-only";
import { connection } from "next/server";
import { getDb } from "./db";

export const PAGE_SIZE = 10;

export type PostSummary = {
  id: number;
  title: string;
  username: string;
  created_at: number;
  comment_count: number;
};

export type Post = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  username: string;
  created_at: number;
  updated_at: number | null;
};

export type Comment = {
  id: number;
  user_id: number;
  content: string;
  username: string;
  created_at: number;
};

// connection(): SQLite 조회는 동기 작업이라, 빌드 때 미리 렌더링되지 않고
// 항상 요청 시점에 실행되도록 명시한다.

export async function listPosts(query: string, requestedPage: number) {
  await connection();
  const db = getDb();
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const where = `WHERE p.title LIKE :pattern ESCAPE '\\' OR p.content LIKE :pattern ESCAPE '\\'`;

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total FROM posts p ${where}`)
    .get({ pattern }) as { total: number };

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), pageCount);

  const posts = db
    .prepare(
      `SELECT p.id, p.title, p.created_at, u.username,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
         FROM posts p JOIN users u ON u.id = p.user_id
         ${where}
        ORDER BY p.id DESC
        LIMIT :limit OFFSET :offset`,
    )
    .all({
      pattern,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }) as PostSummary[];

  return { posts, total, page, pageCount };
}

export async function getPost(id: string): Promise<Post | null> {
  await connection();
  if (!/^\d{1,15}$/.test(id)) return null;
  const row = getDb()
    .prepare(
      `SELECT p.*, u.username
         FROM posts p JOIN users u ON u.id = p.user_id
        WHERE p.id = ?`,
    )
    .get(Number(id)) as Post | undefined;
  return row ?? null;
}

export async function listComments(postId: number): Promise<Comment[]> {
  await connection();
  return getDb()
    .prepare(
      `SELECT c.id, c.user_id, c.content, c.created_at, u.username
         FROM comments c JOIN users u ON u.id = c.user_id
        WHERE c.post_id = ?
        ORDER BY c.id`,
    )
    .all(postId) as Comment[];
}
