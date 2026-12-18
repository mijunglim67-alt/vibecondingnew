"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Bomb, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  HEIGHT,
  MAX_BLAST,
  MAX_SHOT,
  MAX_SPEED,
  START_LIVES,
  WIDTH,
} from "@/game/constants";
import { GameRunner } from "@/game/runner";
import type { Snapshot } from "@/game/types";
import { ControlsCard, TargetsCard } from "./guide-cards";

const INITIAL: Snapshot = {
  phase: "title",
  score: 0,
  highScore: 0,
  lives: START_LIVES,
  area: 1,
  progress: 0,
  boss: false,
  power: { shot: 1, blast: 0, speed: 0, shield: false },
  muted: false,
};

export function ShooterGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runnerRef = useRef<GameRunner | null>(null);
  const [game, setGame] = useState(INITIAL);

  useEffect(() => {
    if (!canvasRef.current) return;
    const runner = new GameRunner(canvasRef.current, setGame);
    runnerRef.current = runner;
    return () => {
      runner.destroy();
      runnerRef.current = null;
    };
  }, []);

  const start = () => runnerRef.current?.start();
  const togglePause = () => runnerRef.current?.togglePause();
  const setBomb = (pressed: boolean) =>
    runnerRef.current?.setTouchBomb(pressed);

  // 클릭 후 포커스를 돌려줘야 Enter·스페이스가 다시 버튼을 누르지 않는다
  const clickPause = (e: MouseEvent<HTMLElement>) => {
    e.currentTarget.blur();
    togglePause();
  };
  const clickMute = (e: MouseEvent<HTMLElement>) => {
    e.currentTarget.blur();
    runnerRef.current?.toggleMute();
  };

  const inGame = game.phase === "playing" || game.phase === "paused";

  // 좁은 창에서는 안내 카드가 게임 아래에 놓인다. 플레이 중에는 숨겨서
  // 페이지가 스크롤되어 게임 화면이 잘리는 일을 막는다.
  const guide = inGame ? "hidden xl:block" : "";

  return (
    <div className="flex w-full flex-col items-center gap-4 xl:flex-row xl:items-start xl:justify-center xl:gap-6">
      <aside
        className={`order-1 w-full max-w-[800px] shrink-0 xl:order-none xl:w-64 ${guide}`}
      >
        <ControlsCard />
      </aside>

      <section
        aria-label="게임"
        className="flex flex-col gap-2 [--chrome:9rem] [@media(max-height:500px)]:[--chrome:6rem]"
        style={{
          width: `min(100%, ${WIDTH}px, calc((100dvh - var(--chrome)) * ${WIDTH / HEIGHT}))`,
        }}
      >
        <div className="flex items-end justify-between gap-2 font-mono tabular-nums">
          <Stat label="SCORE" value={game.score} />
          <Stat label="HIGH" value={game.highScore} />
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={clickPause}
              disabled={!inGame}
              aria-label={game.phase === "paused" ? "계속하기" : "일시정지"}
            >
              {game.phase === "paused" ? <Play /> : <Pause />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={clickMute}
              aria-label={game.muted ? "소리 켜기" : "소리 끄기"}
            >
              {game.muted ? <VolumeX /> : <Volume2 />}
            </Button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-lg ring-1 ring-border">
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            className="block h-auto w-full touch-none select-none"
            aria-label="종스크롤 슈팅 게임 화면"
          />

          {game.phase === "playing" && (
            <Button
              size="icon"
              aria-label="지상 폭격"
              className="absolute right-3 bottom-3 hidden size-16 touch-none rounded-full bg-red-600/70 text-white hover:bg-red-600/70 pointer-coarse:flex [&_svg]:size-7!"
              onPointerDown={() => setBomb(true)}
              onPointerUp={() => setBomb(false)}
              onPointerCancel={() => setBomb(false)}
              onPointerLeave={() => setBomb(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              <Bomb />
            </Button>
          )}

          {game.phase !== "playing" && (
            <div className="absolute inset-0 grid place-items-center bg-black/45 p-4">
              <Card className="w-full max-w-72 bg-card/90 text-center backdrop-blur-sm">
                {game.phase === "title" && (
                  <>
                    <CardHeader>
                      <CardTitle className="text-3xl font-black tracking-widest text-amber-300">
                        SKY RELIC
                      </CardTitle>
                      <CardDescription>
                        하늘은 쏘고, 땅은 폭격하라
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button size="lg" className="w-full" onClick={start}>
                        <Play /> 게임 시작
                      </Button>
                      <p className="text-xs text-muted-foreground pointer-coarse:hidden">
                        방향키 이동 · Z 사격 · X 폭격
                        <br />
                        Space 동시 발사
                      </p>
                      <p className="hidden text-xs text-muted-foreground pointer-coarse:block">
                        화면을 끌어 이동(자동 사격)
                        <br />
                        빨간 버튼으로 폭격
                      </p>
                    </CardContent>
                  </>
                )}

                {game.phase === "paused" && (
                  <>
                    <CardHeader>
                      <CardTitle className="text-2xl">일시정지</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <Button size="lg" className="w-full" onClick={togglePause}>
                        <Play /> 계속하기
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        className="w-full"
                        onClick={start}
                      >
                        <RotateCcw /> 처음부터
                      </Button>
                    </CardContent>
                  </>
                )}

                {game.phase === "gameover" && (
                  <>
                    <CardHeader>
                      <CardTitle className="text-2xl text-red-400">
                        GAME OVER
                      </CardTitle>
                      <CardDescription>AREA {game.area}에서 격추됨</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="font-mono text-3xl font-bold tabular-nums">
                        {game.score.toLocaleString("ko-KR")}
                      </p>
                      {game.score > 0 && game.score === game.highScore && (
                        <Badge>최고 기록!</Badge>
                      )}
                      <Button size="lg" className="w-full" onClick={start}>
                        <RotateCcw /> 다시 하기
                      </Button>
                    </CardContent>
                  </>
                )}
              </Card>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm">
          <Badge variant="secondary">AREA {game.area}</Badge>
          <div
            role="progressbar"
            aria-label="에어리어 진행도"
            aria-valuenow={game.progress}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
          >
            <div
              className={`h-full ${game.boss ? "bg-red-500" : "bg-amber-400"}`}
              style={{ width: `${game.progress}%` }}
            />
          </div>
          {game.boss && <Badge variant="destructive">BOSS</Badge>}
          <span className="font-mono">
            <span className="sr-only">남은 기체</span>▲ × {game.lives}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 [@media(max-height:500px)]:hidden" aria-label="파워업 상태">
          <Badge variant={game.power.shot === MAX_SHOT ? "default" : "outline"}>
            사격 {2 ** game.power.shot}발
          </Badge>
          <PowerBadge label="폭격" level={game.power.blast} max={MAX_BLAST} />
          <PowerBadge label="속도" level={game.power.speed} max={MAX_SPEED} />
          <Badge variant={game.power.shield ? "default" : "outline"}>
            보호막 {game.power.shield ? "ON" : "OFF"}
          </Badge>
        </div>
      </section>

      <aside
        className={`order-2 w-full max-w-[800px] shrink-0 xl:order-none xl:w-64 ${guide}`}
      >
        <TargetsCard />
      </aside>
    </div>
  );
}

function PowerBadge({
  label,
  level,
  max,
}: {
  label: string;
  level: number;
  max: number;
}) {
  return (
    <Badge variant={level === max ? "default" : "outline"}>
      {label} {level === max ? "MAX" : `${level}/${max}`}
    </Badge>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg leading-tight font-bold">
        {String(value).padStart(7, "0")}
      </div>
    </div>
  );
}
