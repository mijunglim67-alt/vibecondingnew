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
import { getDb } from "@/lib/db";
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
  return typeof value === "string" ? value : "";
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
  const result = getDb()
    .prepare(
      `INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)
       ON CONFLICT(username) DO NOTHING`,
    )
    .run(username, passwordHash, Date.now());
  if (result.changes === 0) return { error: "이미 사용 중인 아이디입니다." };

  await createSession(Number(result.lastInsertRowid));
  redirect("/");
}

export async function login(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = text(formData, "password");
  const user = getDb()
    .prepare("SELECT id, password_hash FROM users WHERE username = ?")
    .get(readUsername(formData)) as
    | { id: number; password_hash: string }
    | undefined;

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

  const { lastInsertRowid } = getDb()
    .prepare(
      "INSERT INTO posts (user_id, title, content, created_at) VALUES (?, ?, ?, ?)",
    )
    .run(user.id, title, content, Date.now());
  redirect(`/posts/${lastInsertRowid}`);
}

// 수정·삭제는 SQL 조건에 user_id를 넣어 작성자 본인만 가능하게 한다.

export async function updatePost(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const id = Number(text(formData, "id"));
  const { title, content, error } = readPost(formData);
  if (error) return { error };

  const { changes } = getDb()
    .prepare(
      "UPDATE posts SET title = ?, content = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    )
    .run(title, content, Date.now(), id, user.id);
  if (changes === 0) return { error: "수정할 수 없는 게시글입니다." };
  redirect(`/posts/${id}`);
}

export async function deletePost(formData: FormData) {
  const user = await requireUser();
  getDb()
    .prepare("DELETE FROM posts WHERE id = ? AND user_id = ?")
    .run(Number(text(formData, "id")), user.id);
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
  const { changes } = getDb()
    .prepare(
      `INSERT INTO comments (post_id, user_id, content, created_at)
       SELECT id, ?, ?, ? FROM posts WHERE id = ?`,
    )
    .run(user.id, content, Date.now(), Number(text(formData, "postId")));
  if (changes === 0) return { error: "삭제된 게시글입니다." };
  refresh();
  return null;
}

export async function deleteComment(formData: FormData) {
  const user = await requireUser();
  getDb()
    .prepare("DELETE FROM comments WHERE id = ? AND user_id = ?")
    .run(Number(text(formData, "id")), user.id);
  refresh();
}
