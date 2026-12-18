import { HEIGHT, WIDTH } from "./constants";
import type { Engine } from "./engine";
import { drawFruit, drawItem, drawShip, drawWatermelon } from "./sprites";
import { biomeAt, hash, type Biome } from "./terrain";
import type { Explosion, GroundEnemy, Point } from "./types";

const CHUNK = 192;
const CELL = 4;
/** 논리 해상도 대비 캔버스 내부 배율 */
const SCALE = 2;

type Ctx = CanvasRenderingContext2D;

const PALETTE: Record<Biome, [string, string, string]> = {
  water: ["#1f5f8b", "#23679a", "#1b567f"],
  shore: ["#d8c48a", "#cfba7e", "#e0ce98"],
  grass: ["#5c9a3c", "#62a341", "#568f38"],
  forest: ["#2f6b2c", "#4a8f3a", "#1f4d22"],
  desert: ["#c2a15f", "#caaa69", "#b99856"],
  road: ["#a89a80", "#b0a289", "#9d8f76"],
};

export class Renderer {
  private ctx: Ctx;
  private chunks = new Map<number, HTMLCanvasElement>();

  constructor(canvas: HTMLCanvasElement) {
    canvas.width = WIDTH * SCALE;
    canvas.height = HEIGHT * SCALE;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D를 사용할 수 없습니다.");
    this.ctx = ctx;
  }

  draw(g: Engine): void {
    const { ctx } = this;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
    this.drawTerrain(g.scroll);

    for (const e of g.ground) if (!e.hidden) drawGround(ctx, e, g.player);
    for (const e of g.explosions) if (e.ground) drawExplosion(ctx, e);

    if (g.boss) drawWatermelon(ctx, g.boss, g.tick);
    this.drawBomb(g);

    ctx.fillStyle = "rgba(0,0,0,.28)";
    for (const e of g.air) {
      ctx.beginPath();
      ctx.ellipse(e.x + 16, e.y + 22, e.r * 0.8, e.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const e of g.air) drawFruit(ctx, e);
    for (const item of g.items) drawItem(ctx, item);

    for (const s of g.shots) {
      // 진행 방향으로 기울어진 광선
      const lean = s.vx * 0.7;
      ctx.lineCap = "round";
      ctx.strokeStyle = g.power.shot >= 3 ? "#4fe0ff" : "#ffe97a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s.x - lean, s.y + 7);
      ctx.lineTo(s.x + lean, s.y - 7);
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    this.drawPlayer(g);

    for (const e of g.explosions) if (!e.ground) drawExplosion(ctx, e);
    for (const b of g.bullets) {
      ctx.fillStyle = "#2a0a0a";
      circle(ctx, b.x, b.y, 5);
      ctx.fillStyle = g.tick % 8 < 4 ? "#ff5a4a" : "#ffd34a";
      circle(ctx, b.x, b.y, 4);
      ctx.fillStyle = "#fff";
      circle(ctx, b.x, b.y, 1.8);
    }

    for (const p of g.popups) this.text(p.text, p.x, p.y, 12, "#fff6b0");
    this.drawMessages(g);
  }

  private drawTerrain(scroll: number): void {
    const first = Math.floor(scroll / CHUNK);
    const last = Math.floor((scroll + HEIGHT) / CHUNK);
    for (const key of this.chunks.keys()) {
      if (key < first) this.chunks.delete(key);
    }
    for (let i = first; i <= last; i++) {
      let chunk = this.chunks.get(i);
      if (!chunk) {
        chunk = renderChunk(i);
        this.chunks.set(i, chunk);
      }
      this.ctx.drawImage(chunk, 0, HEIGHT + scroll - (i + 1) * CHUNK);
    }
  }

  private drawBomb(g: Engine): void {
    const b = g.bomb;
    if (!b) return;
    const { ctx } = this;
    ctx.strokeStyle = "#ff4d4d";
    ctx.lineWidth = 2;
    cross(ctx, b.target.x, b.target.y, 7);
    const t = b.age / b.flight;
    const x = b.from.x + (b.target.x - b.from.x) * t;
    const y = b.from.y + (b.target.y - b.from.y) * t;
    const r = 5.5 - t * 3;
    ctx.fillStyle = "#1c2733";
    circle(ctx, x, y, r + 1);
    ctx.fillStyle = "#bfe3ff";
    circle(ctx, x, y, r);
  }

  private drawPlayer(g: Engine): void {
    const p = g.player;
    if (!p.alive || g.phase === "gameover") return;
    const { ctx } = this;
    if (g.phase === "title") {
      drawShip(ctx, p, g.power, g.tick);
      return;
    }

    const r = g.reticle;
    ctx.strokeStyle = g.locked && g.tick % 8 < 4 ? "#ff3030" : "#e8f6ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x - 11, r.y - 11, 22, 22);
    cross(ctx, r.x, r.y, 5);

    // 무적 시간에는 반투명하게 깜빡인다 (완전히 사라지지 않게)
    ctx.globalAlpha = p.invulnerable > 0 && g.tick % 16 < 8 ? 0.55 : 1;
    drawShip(ctx, p, g.power, g.tick);
    ctx.globalAlpha = 1;
  }

  private drawMessages(g: Engine): void {
    if (g.phase !== "playing") return;
    const x = WIDTH / 2;
    if (g.areaStep < 130) {
      this.text(`AREA ${g.area}`, x, 230, 30, "#ffffff");
      this.text("READY!", x, 262, 16, "#ffe97a");
    }
    const { boss } = g;
    if (boss?.state === "enter" && g.tick % 30 < 20) {
      this.text("WARNING", x, 290, 32, "#ff5a4a");
    }
    if (boss?.state === "fight" && boss.stateAge < 180) {
      this.text("중앙 코어를 폭격하세요!", x, 260, 16, "#ffe97a");
    }
    if (boss?.state === "dying") {
      this.text(`AREA ${g.area} CLEAR`, x, 290, 28, "#ffe97a");
    }
  }

  private text(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
  ): void {
    const { ctx } = this;
    ctx.font = `bold ${size}px Consolas, "Malgun Gothic", ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, size / 6);
    ctx.strokeStyle = "rgba(0,0,0,.75)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
}

// ── 지형 ──────────────────────────────────────────────────────

/** index번째 청크를 한 번만 그려 두고 스크롤할 때는 이미지로 재사용한다. */
function renderChunk(index: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = CHUNK;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const top = (index + 1) * CHUNK;
  for (let y = 0; y < CHUNK; y += CELL) {
    const worldY = top - y;
    for (let x = 0; x < WIDTH; x += CELL) {
      const biome = biomeAt(x, worldY);
      const cx = x / CELL;
      const cy = worldY / CELL;
      const h = hash(cx, cy);
      let shade = h < 0.7 ? 0 : h < 0.85 ? 1 : 2;
      if (biome === "forest") {
        // 4칸 주기로 빛과 그림자를 넣어 나무 윗면처럼 보이게 한다
        const tx = (cx + (Math.floor(cy / 4) % 2) * 2) % 4;
        const ty = cy % 4;
        shade = tx === 3 || ty === 0 ? 2 : tx < 2 && ty > 1 ? 1 : 0;
      } else if (biome === "water") {
        shade = cy % 7 === 0 && h > 0.4 ? 1 : h > 0.93 ? 2 : 0;
      }
      ctx.fillStyle = PALETTE[biome][shade];
      ctx.fillRect(x, y, CELL, CELL);
    }
  }
  if (index % 7 === 3) {
    drawGlyph(ctx, 90 + hash(index, 1) * (WIDTH - 180), CHUNK / 2, index);
  }
  return canvas;
}

/** 나스카 지상화를 닮은 무늬 */
function drawGlyph(ctx: Ctx, x: number, y: number, seed: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hash(seed, 2) * 6);
  ctx.strokeStyle = "rgba(255,240,200,.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (hash(seed, 3) < 0.5) {
    for (let a = 0; a < 20; a += 0.2) {
      ctx.lineTo(Math.cos(a) * a * 3, Math.sin(a) * a * 3);
    }
  } else {
    // 날개를 편 새
    ctx.moveTo(0, -60);
    ctx.lineTo(0, 45);
    for (let i = 0; i < 5; i++) {
      ctx.moveTo(-62 + i * 7, -22 + i * 9);
      ctx.lineTo(0, -12 + i * 6);
      ctx.lineTo(62 - i * 7, -22 + i * 9);
    }
    ctx.moveTo(-16, 62);
    ctx.lineTo(0, 45);
    ctx.lineTo(16, 62);
  }
  ctx.stroke();
  ctx.restore();
}

// ── 도형 도우미 ───────────────────────────────────────────────

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx: Ctx, points: number[]): void {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) {
    ctx.lineTo(points[i], points[i + 1]);
  }
  ctx.closePath();
  ctx.fill();
}

function cross(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.stroke();
}

// ── 적 ────────────────────────────────────────────────────────

function drawGround(ctx: Ctx, e: GroundEnemy, aim: Point): void {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.fillRect(-e.r + 4, -e.r + 5, e.r * 2, e.r * 2);
  switch (e.kind) {
    case "pyramid":
      ctx.fillStyle = "#e4e9ee";
      poly(ctx, [-14, -14, 14, -14, 0, 0]);
      ctx.fillStyle = "#c3ccd5";
      poly(ctx, [-14, -14, 0, 0, -14, 14]);
      ctx.fillStyle = "#8c98a5";
      poly(ctx, [14, -14, 14, 14, 0, 0]);
      ctx.fillStyle = "#66717d";
      poly(ctx, [-14, 14, 14, 14, 0, 0]);
      break;
    case "dome":
      ctx.fillStyle = "#4a535e";
      ctx.fillRect(-14, -14, 28, 28);
      ctx.fillStyle = "#aeb9c5";
      circle(ctx, 0, 0, 11);
      ctx.fillStyle = "#dfe6ec";
      circle(ctx, -2, -2, 7);
      ctx.fillStyle = e.age % 60 < 30 ? "#d9322b" : "#7d1d1a";
      circle(ctx, 0, 0, 4);
      break;
    case "tank":
      ctx.fillStyle = "#2f363f";
      ctx.fillRect(-14, -11, 28, 5);
      ctx.fillRect(-14, 6, 28, 5);
      ctx.fillStyle = "#93a0ad";
      ctx.fillRect(-12, -8, 24, 16);
      ctx.rotate(Math.atan2(aim.y - e.y, aim.x - e.x));
      ctx.fillStyle = "#3b444f";
      ctx.fillRect(0, -2, 17, 4);
      ctx.fillStyle = "#d0d8e0";
      circle(ctx, 0, 0, 6);
      break;
    case "bunker":
      ctx.fillStyle = "#59636f";
      ctx.fillRect(-20, -20, 40, 40);
      ctx.fillStyle = "#8f9ba8";
      for (const x of [-12, 12]) for (const y of [-12, 12]) circle(ctx, x, y, 7);
      ctx.fillStyle = "#c9d2db";
      ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = "#d9322b";
      circle(ctx, 0, 0, 5);
      break;
    case "tower":
      ctx.fillStyle = "#8d6a1d";
      circle(ctx, 0, 0, 14);
      ctx.fillStyle = "#ffd45c";
      circle(ctx, 0, 0, 11);
      ctx.fillStyle = "#fff3c0";
      poly(ctx, [0, -10, 5, 0, 0, 10, -5, 0]);
      break;
  }
  ctx.restore();
}

function drawExplosion(ctx: Ctx, e: Explosion): void {
  const t = e.age / e.life;
  const r = e.size * (0.3 + 0.7 * Math.sqrt(t));
  ctx.save();
  ctx.globalAlpha = 1 - t * t;
  ctx.fillStyle = e.color ?? "#e5482d";
  circle(ctx, e.x, e.y, r * (1 - t * 0.4));
  ctx.fillStyle = "#ffb13d";
  circle(ctx, e.x, e.y, r * 0.75 * (1 - t * 0.6));
  ctx.fillStyle = "#fffbe0";
  circle(ctx, e.x, e.y, r * 0.5 * (1 - t));
  ctx.fillStyle = e.color ?? "#ffd98a";
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + e.size;
    const x = e.x + Math.cos(a) * r * 1.2;
    const y = e.y + Math.sin(a) * r * 1.2;
    circle(ctx, x, y, 2.4 * (1 - t * 0.5));
  }
  ctx.restore();
}
