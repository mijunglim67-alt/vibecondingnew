import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | undefined;

/**
 * 태그드 템플릿으로 쿼리를 실행한다. `${값}`은 문자열로 합쳐지지 않고
 * 파라미터로 전달되므로 SQL 인젝션에 안전하다.
 */
export async function sql<Row>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<Row[]> {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL 환경 변수가 설정되지 않았습니다.");
    client = neon(url);
  }
  return (await client(strings, ...values)) as Row[];
}
