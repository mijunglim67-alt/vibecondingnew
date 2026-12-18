# SKY RELIC

제비우스에서 영감을 받은 종스크롤 슈팅 게임. Next.js · TypeScript · shadcn/ui · Canvas 2D.

```bash
npm install
npm run dev
```

## 구조

- `src/game/engine.ts` — 화면과 무관한 게임 규칙 (60Hz 고정 시뮬레이션)
- `src/game/terrain.ts` — 절차적으로 생성되는 지형
- `src/game/renderer.ts` — Canvas 그리기
- `src/game/audio.ts` — Web Audio 합성 효과음
- `src/game/runner.ts` — 게임 루프, 키보드·터치 입력, 최고 점수 저장
- `src/components/game/` — shadcn 기반 HUD와 메뉴

속도, 기체 수, 에어리어 길이는 `src/game/constants.ts`에서 조절합니다.
