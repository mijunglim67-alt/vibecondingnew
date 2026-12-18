"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import {
  createSession,
  destroySession,
  hashPassword,
  requireUser,
  verifyPassword,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import {
  COMMENT_MAX,
  CONTENT_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  TITLE_MAX,
  USERNAME_MAX,
  USERNAME_MIN,
} from "@/lib/limits";

export type FormState = { error: string } | null;

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  // PostgreSQL의 TEXT에는 NUL 문자를 저장할 수 없다.
  return typeof value === "string" ? value.replaceAll("\0", "") : "";
}

// 잘못된 값은 어떤 행과도 일치하지 않는 0으로 바꾼다.
function readId(formData: FormData, name: string): number {
  const value = text(formData, name);
  return /^\d{1,9}$/.test(value) ? Number(value) : 0;
}

const readUsername = (formData: FormData) =>
  text(formData, "username").trim().toLowerCase();

/* ---------- 회원 ---------- */

export async function signup(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const username = readUsername(formData);
  const password = text(formData, "password");

  if (
    !/^[a-z0-9_]+$/.test(username) ||
    username.length < USERNAME_MIN ||
    username.length > USERNAME_MAX
  ) {
    return {
      error: `아이디는 영문, 숫자, 밑줄(_)로 ${USERNAME_MIN}~${USERNAME_MAX}자여야 합니다.`,
    };
  }
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    return {
      error: `비밀번호는 ${PASSWORD_MIN}~${PASSWORD_MAX}자여야 합니다.`,
    };
  }

  const passwordHash = await hashPassword(password);
  const [user] = await sql<{ id: number }>`
    INSERT INTO users (username, password_hash)
    VALUES (${username}, ${passwordHash})
    ON CONFLICT (username) DO NOTHING
    RETURNING id`;
  if (!user) return { error: "이미 사용 중인 아이디입니다." };

  await createSession(user.id);
  redirect("/");
}

export async function login(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = text(formData, "password");
  const [user] = await sql<{ id: number; password_hash: string }>`
    SELECT id, password_hash FROM users
     WHERE username = ${readUsername(formData)}`;

  if (
    !user ||
    password.length > PASSWORD_MAX ||
    !(await verifyPassword(password, user.password_hash))
  ) {
    return { error: "아이디 또는 비밀번호가 올바르지 않습니다." };
  }

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

/* ---------- 게시글 ---------- */

function readPost(formData: FormData) {
  const title = text(formData, "title").trim();
  const content = text(formData, "content").trim();
  let error: string | null = null;
  if (!title) error = "제목을 입력해 주세요.";
  else if (title.length > TITLE_MAX)
    error = `제목은 ${TITLE_MAX}자까지 입력할 수 있습니다.`;
  else if (!content) error = "내용을 입력해 주세요.";
  else if (content.length > CONTENT_MAX)
    error = `내용은 ${CONTENT_MAX}자까지 입력할 수 있습니다.`;
  return { title, content, error };
}

export async function createPost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const { title, content, error } = readPost(formData);
  if (error) return { error };

  const [post] = await sql<{ id: number }>`
    INSERT INTO posts (user_id, title, content)
    VALUES (${user.id}, ${title}, ${content})
    RETURNING id`;
  redirect(`/posts/${post.id}`);
}

// 수정·삭제는 SQL 조건에 user_id를 넣어 작성자 본인만 가능하게 한다.

export async function updatePost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const id = readId(formData, "id");
  const { title, content, error } = readPost(formData);
  if (error) return { error };

  const updated = await sql`
    UPDATE posts SET title = ${title}, content = ${content}, updated_at = now()
     WHERE id = ${id} AND user_id = ${user.id}
    RETURNING id`;
  if (updated.length === 0) return { error: "수정할 수 없는 게시글입니다." };
  redirect(`/posts/${id}`);
}

export async function deletePost(formData: FormData) {
  const user = await requireUser();
  await sql`
    DELETE FROM posts
     WHERE id = ${readId(formData, "id")} AND user_id = ${user.id}`;
  redirect("/");
}

/* ---------- 댓글 ---------- */

export async function createComment(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const content = text(formData, "content").trim();
  if (!content) return { error: "댓글을 입력해 주세요." };
  if (content.length > COMMENT_MAX)
    return { error: `댓글은 ${COMMENT_MAX}자까지 입력할 수 있습니다.` };

  // 그 사이 글이 삭제되었으면 아무것도 추가되지 않는다.
  const created = await sql`
    INSERT INTO comments (post_id, user_id, content)
    SELECT id, ${user.id}::int, ${content}::text FROM posts
     WHERE id = ${readId(formData, "postId")}
    RETURNING id`;
  if (created.length === 0) return { error: "삭제된 게시글입니다." };
  refresh();
  return null;
}

export async function deleteComment(formData: FormData) {
  const user = await requireUser();
  await sql`
    DELETE FROM comments
     WHERE id = ${readId(formData, "id")} AND user_id = ${user.id}`;
  refresh();
}
