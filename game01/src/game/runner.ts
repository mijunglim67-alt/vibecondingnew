import { GameAudio } from "./audio";
import { AREA_LENGTH, STEP_MS, WIDTH } from "./constants";
import { Engine } from "./engine";
import { Renderer } from "./renderer";
import type { Input, Snapshot } from "./types";

const HIGH_SCORE_KEY = "sky-relic:high-score";

const KEYS = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  shot: ["KeyZ", "KeyJ", "Space"],
  bomb: ["KeyX", "KeyK", "Space"],
};
const GAME_KEYS = new Set(Object.values(KEYS).flat());

/** 엔진·렌더러·오디오·입력을 묶어 브라우저에서 실행한다. */
export class GameRunner {
  private engine = new Engine();
  private audio = new GameAudio();
  private renderer: Renderer;
  private abort = new AbortController();
  private keys = new Set<string>();
  private input: Input = {
    x: 0,
    y: 0,
    shot: false,
    bomb: false,
    dragX: 0,
    dragY: 0,
  };
  private drag: { id: number; x: number; y: number } | null = null;
  private touchBomb = false;
  private frame = 0;
  private lastTime = 0;
  private accumulator = 0;
  private lastSnapshot = "";
  private savedHighScore = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private onSnapshot: (snapshot: Snapshot) => void,
  ) {
    this.renderer = new Renderer(canvas);
    this.loadHighScore();
    this.listen();
    this.frame = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.abort.abort();
    this.saveHighScore();
    this.audio.close();
  }

  start(): void {
    this.audio.unlock();
    this.clearInput();
    this.engine.start();
  }

  togglePause(): void {
    this.audio.unlock();
    this.clearInput();
    this.engine.togglePause();
  }

  toggleMute(): void {
    this.audio.muted = !this.audio.muted;
  }

  setTouchBomb(pressed: boolean): void {
    this.touchBomb = pressed;
  }

  private loop = (time: number): void => {
    this.frame = requestAnimationFrame(this.loop);
    // 탭 전환 등으로 오래 멈췄다면 밀린 시간을 한꺼번에 돌리지 않는다
    this.accumulator += Math.min(100, time - (this.lastTime || time));
    this.lastTime = time;

    while (this.accumulator >= STEP_MS) {
      this.accumulator -= STEP_MS;
      this.readInput();
      this.engine.step(this.input);
    }

    for (const sound of new Set(this.engine.sounds)) {
      this.audio.play(sound);
      if (sound === "playerHit" || sound === "gameover") this.saveHighScore();
    }
    this.engine.sounds = [];
    const { phase, boss } = this.engine;
    this.audio.updateMusic(
      phase !== "playing" ? null : boss ? "boss" : "stage",
    );

    this.renderer.draw(this.engine);
    this.publish();
  };

  private publish(): void {
    const e = this.engine;
    const snapshot: Snapshot = {
      phase: e.phase,
      score: e.score,
      highScore: e.highScore,
      lives: e.lives,
      area: e.area,
      progress: Math.min(100, Math.floor((e.areaStep / AREA_LENGTH) * 100)),
      boss: e.boss !== null,
      power: { ...e.power },
      muted: this.audio.muted,
    };
    // 값이 바뀐 프레임에만 React를 다시 그린다
    const key = JSON.stringify(snapshot);
    if (key === this.lastSnapshot) return;
    this.lastSnapshot = key;
    this.onSnapshot(snapshot);
  }

  // ── 입력 ────────────────────────────────────────────────────

  private readInput(): void {
    const held = (codes: string[]) => codes.some((c) => this.keys.has(c));
    this.input.x = Number(held(KEYS.right)) - Number(held(KEYS.left));
    this.input.y = Number(held(KEYS.down)) - Number(held(KEYS.up));
    this.input.shot = held(KEYS.shot) || this.drag !== null;
    this.input.bomb = held(KEYS.bomb) || this.touchBomb;
  }

  private clearInput(): void {
    this.keys.clear();
    this.drag = null;
    this.touchBomb = false;
    this.input.dragX = 0;
    this.input.dragY = 0;
  }

  /** 창이 포커스를 잃으면 자동으로 일시정지한다. */
  private suspend = (): void => {
    this.clearInput();
    if (this.engine.phase === "playing") this.engine.togglePause();
  };

  private listen(): void {
    const { canvas } = this;
    const options = { signal: this.abort.signal };

    window.addEventListener("keydown", this.onKeyDown, options);
    window.addEventListener("keyup", (e) => this.keys.delete(e.code), options);
    window.addEventListener("blur", this.suspend, options);
    window.addEventListener("pagehide", () => this.saveHighScore(), options);
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) this.suspend();
      },
      options,
    );

    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType === "mouse" || this.drag) return;
        canvas.setPointerCapture(e.pointerId);
        this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      },
      options,
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (this.drag?.id !== e.pointerId) return;
        const scale = WIDTH / canvas.clientWidth;
        this.input.dragX += (e.clientX - this.drag.x) * scale;
        this.input.dragY += (e.clientY - this.drag.y) * scale;
        this.drag.x = e.clientX;
        this.drag.y = e.clientY;
      },
      options,
    );
    const release = (e: PointerEvent) => {
      if (this.drag?.id === e.pointerId) this.drag = null;
    };
    canvas.addEventListener("pointerup", release, options);
    canvas.addEventListener("pointercancel", release, options);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const { phase } = this.engine;

    if (phase === "playing" && GAME_KEYS.has(e.code)) {
      // 방향키·스페이스의 페이지 스크롤과 버튼 클릭을 막는다
      e.preventDefault();
      this.keys.add(e.code);
      return;
    }
    if (e.repeat) return;
    if (e.code === "KeyP" || e.code === "Escape") this.togglePause();
    if (e.code === "KeyM") this.toggleMute();
    // 버튼에 포커스가 있으면 Enter는 그 버튼의 클릭으로 처리된다
    if (e.code === "Enter" && !(e.target instanceof HTMLButtonElement)) {
      if (phase === "title" || phase === "gameover") this.start();
      else if (phase === "paused") this.togglePause();
    }
  };

  // ── 최고 점수 ───────────────────────────────────────────────

  private loadHighScore(): void {
    try {
      const saved = Number(localStorage.getItem(HIGH_SCORE_KEY));
      if (!Number.isFinite(saved)) return;
      this.savedHighScore = saved;
      this.engine.highScore = saved;
    } catch {
      // 저장소가 차단된 환경에서는 기록 없이 진행한다
    }
  }

  private saveHighScore(): void {
    if (this.engine.highScore <= this.savedHighScore) return;
    this.savedHighScore = this.engine.highScore;
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(this.savedHighScore));
    } catch {
      // 위와 동일
    }
  }
}
