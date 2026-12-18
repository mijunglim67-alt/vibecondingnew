# DemoBoard

Next.js(App Router) · TypeScript · shadcn/ui · SQLite로 만든 게시판입니다.

## 실행

Node.js 22.13 이상이 필요합니다.

```bash
npm install
npm run dev
```

http://localhost:3000 에서 확인합니다.

## 기능

- 아이디·비밀번호만으로 회원가입 / 로그인 / 로그아웃
- 게시글 목록(페이지 나누기, 검색), 작성, 수정, 삭제
- 댓글 작성, 삭제
- 읽기는 누구나, 쓰기는 회원만, 수정·삭제는 작성자만 가능

## 데이터

첫 요청 때 `data/board.db`(SQLite)가 자동으로 만들어집니다. 초기화하려면 서버를 끄고 `data` 폴더를 지우세요.

배포할 때는 파일이 유지되는 서버와 HTTPS가 필요합니다. Vercel 같은 서버리스 환경에서는 파일이 보존되지 않으므로 외부 DB로 바꿔야 합니다.

## 구조

| 경로 | 역할 |
| --- | --- |
| `src/app/actions.ts` | 회원·게시글·댓글 처리(Server Actions) |
| `src/lib/auth.ts` | 비밀번호 해시, 세션 |
| `src/lib/db.ts` | DB 연결과 테이블 |
| `src/lib/posts.ts` | 게시글·댓글 조회 |
| `src/components/ui` | shadcn/ui 컴포넌트 |
