# DemoBoard

Next.js(App Router) · TypeScript · shadcn/ui · Neon(PostgreSQL)으로 만든 게시판입니다.

## 실행

Node.js 22.13 이상이 필요합니다. `.env.example`을 `.env`로 복사해 Neon 접속 문자열을 넣은 뒤 실행하세요.

```bash
npm install
npm run db:setup   # 최초 1회, 테이블 생성
npm run dev
```

http://localhost:3000 에서 확인합니다.

## 기능

- 아이디·비밀번호만으로 회원가입 / 로그인 / 로그아웃
- 게시글 목록(페이지 나누기, 검색), 작성, 수정, 삭제
- 댓글 작성, 삭제
- 읽기는 누구나, 쓰기는 회원만, 수정·삭제는 작성자만 가능

## 데이터

Neon PostgreSQL에 저장됩니다. `.env`에는 비밀번호가 들어 있으므로 커밋하지 마세요(`.gitignore`에 등록됨).

배포할 때는 호스팅 환경 변수에 `DATABASE_URL`을 등록하고 HTTPS로 서비스해야 합니다.

## 구조

| 경로 | 역할 |
| --- | --- |
| `src/app/actions.ts` | 회원·게시글·댓글 처리(Server Actions) |
| `src/lib/auth.ts` | 비밀번호 해시, 세션 |
| `src/lib/db.ts` | DB 연결 |
| `scripts/setup-db.mjs` | 테이블 생성 |
| `src/lib/posts.ts` | 게시글·댓글 조회 |
| `src/components/ui` | shadcn/ui 컴포넌트 |
