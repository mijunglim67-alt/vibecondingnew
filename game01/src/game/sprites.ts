import type { AirEnemy, AirKind, Boss, Item, ItemKind, PowerState } from "./types";

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;

/** 과일이 터질 때 튀는 과즙 색 */
export const JUICE: Record<AirKind, string> = {
  ring: "#ff9a1f",
  dart: "#ff3b57",
  orb: "#e8323c",
  wing: "#ffe14a",
  plate: "#8a5a33",
};

export const ITEM_STYLE: Record<ItemKind, { label: string; color: string }> = {
  shot: { label: "P", color: "#e8403a" },
  blast: { label: "B", color: "#f08a1d" },
  speed: { label: "S", color: "#2f8fe8" },
  shield: { label: "D", color: "#22a86b" },
};

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry = rx, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}

function polygon(ctx: Ctx, points: number[]) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
}

/** 현재 경로를 채우고 어두운 외곽선을 두른다 */
function paint(ctx: Ctx, fill: string | CanvasGradient, outline: string, width = 2) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = width;
  ctx.stroke();
}

function shade(ctx: Ctx, r: number, light: string, base: string, dark: string) {
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 1, 0, 0, r * 1.15);
  g.addColorStop(0, light);
  g.addColorStop(0.5, base);
  g.addColorStop(1, dark);
  return g;
}

function leaf(ctx: Ctx, x: number, y: number, rot: number) {
  ellipse(ctx, x, y, 6, 2.8, rot);
  paint(ctx, "#4fb83d", "#1d5a1c", 1.2);
}

/** 화난 눈 */
function eyes(ctx: Ctx, y: number, gap: number) {
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#fff";
    ellipse(ctx, side * gap, y, 3, 3.2);
    ctx.fill();
    ctx.fillStyle = "#1a1010";
    ellipse(ctx, side * gap * 0.85, y + 0.8, 1.5);
    ctx.fill();
    ctx.strokeStyle = "#1a1010";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side * (gap + 3.5), y - 5);
    ctx.lineTo(side * (gap - 3), y - 2.5);
    ctx.stroke();
  }
}

// ── 과일 적기 ─────────────────────────────────────────────────

export function drawFruit(ctx: Ctx, e: AirEnemy): void {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const wobble = Math.sin(e.age / 8) * 0.18;

  switch (e.kind) {
    case "ring": // 오렌지
      ctx.rotate(wobble);
      ellipse(ctx, 0, 0, 13.5);
      paint(ctx, shade(ctx, 13, "#ffd27a", "#ff9a1f", "#d96a00"), "#7a3500");
      ctx.fillStyle = "rgba(150,70,0,.45)";
      for (const [x, y] of [[-8, 5], [-3, 9], [4, 8], [9, 3], [0, -8]]) {
        ctx.fillRect(x, y, 1.3, 1.3);
      }
      leaf(ctx, 5, -13, -0.4);
      eyes(ctx, 0, 5);
      break;

    case "dart": // 딸기: 뾰족한 끝이 진행 방향
      ctx.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(-9, 12, -17, -2, -11, -9);
      ctx.bezierCurveTo(-7, -13, 7, -13, 11, -9);
      ctx.bezierCurveTo(17, -2, 9, 12, 0, 18);
      paint(ctx, shade(ctx, 15, "#ff8d98", "#f0294a", "#a80d2c"), "#5c0618");
      ctx.fillStyle = "#ffe08a";
      for (const [x, y] of [[-8, -3], [8, -3], [-5, 6], [5, 6], [0, 11], [0, -5]]) {
        ellipse(ctx, x, y, 0.9, 1.5);
        ctx.fill();
      }
      polygon(ctx, [-12, -10, -6, -8, 0, -4, 6, -8, 12, -10, 5, -13, 0, -18, -5, -13]);
      paint(ctx, "#4fb83d", "#1d5a1c", 1.2);
      eyes(ctx, 1, 4.5);
      break;

    case "orb": // 사과
      ctx.rotate(wobble);
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.bezierCurveTo(6, -14, 15, -9, 14, 1);
      ctx.bezierCurveTo(13, 10, 6, 15, 0, 12);
      ctx.bezierCurveTo(-6, 15, -13, 10, -14, 1);
      ctx.bezierCurveTo(-15, -9, -6, -14, 0, -8);
      paint(ctx, shade(ctx, 14, "#ff9c8c", "#e02a30", "#8c0f18"), "#4d060c");
      ctx.strokeStyle = "#5a3a1a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(2, -15);
      ctx.stroke();
      leaf(ctx, 8, -14, -0.3);
      eyes(ctx, 0, 5);
      break;

    case "wing": // 바나나
      ctx.rotate(wobble * 0.6);
      ctx.beginPath();
      ctx.moveTo(-22, -11);
      ctx.quadraticCurveTo(0, 8, 22, -11);
      ctx.quadraticCurveTo(21, 13, 0, 15);
      ctx.quadraticCurveTo(-21, 13, -22, -11);
      paint(ctx, "#ffdc3d", "#6b4d05");
      ctx.strokeStyle = "#d9a514";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.quadraticCurveTo(0, 17, 18, -2);
      ctx.stroke();
      ctx.fillStyle = "#5a3c10";
      for (const side of [-1, 1]) {
        ellipse(ctx, side * 22, -11, 2.6);
        ctx.fill();
      }
      eyes(ctx, 5, 5);
      break;

    case "plate": // 코코넛: 파괴 불가
      ctx.rotate(e.age / 14);
      ellipse(ctx, 0, 0, 20);
      paint(ctx, shade(ctx, 20, "#b98556", "#7d4f2a", "#43270f"), "#25140a", 2.5);
      ctx.strokeStyle = "rgba(230,190,140,.4)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
        ctx.lineTo(Math.cos(a + 0.2) * 17, Math.sin(a + 0.2) * 17);
        ctx.stroke();
      }
      ctx.fillStyle = "#1e1008";
      for (const [x, y] of [[-5, -3], [5, -3], [0, 6]]) {
        ellipse(ctx, x, y, 2.8);
        ctx.fill();
      }
      break;
  }
  ctx.restore();
}

// ── 수박 보스 ─────────────────────────────────────────────────

export function drawWatermelon(ctx: Ctx, b: Boss, tick: number): void {
  ctx.save();
  ctx.translate(b.x + 26, b.y + 36);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ellipse(ctx, 0, 0, 104, 72);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(b.x, b.y);
  ellipse(ctx, 0, 0, 104, 72);
  paint(ctx, "#2f8f3a", "#0d3314", 3);
  // 껍질 줄무늬
  ctx.strokeStyle = "#145222";
  ctx.lineWidth = 6;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 92, Math.sin(a) * 61);
    ctx.lineTo(Math.cos(a) * 100, Math.sin(a) * 68);
    ctx.stroke();
  }
  ctx.fillStyle = "#e4f5c4";
  ellipse(ctx, 0, 0, 92, 61);
  ctx.fill();
  const flesh = ctx.createRadialGradient(0, 0, 10, 0, 0, 88);
  flesh.addColorStop(0, "#ff6f73");
  flesh.addColorStop(1, "#e2303f");
  ctx.fillStyle = flesh;
  ellipse(ctx, 0, 0, 86, 55);
  ctx.fill();
  ctx.fillStyle = "#2a1012";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.13;
    ellipse(ctx, Math.cos(a) * 38, Math.sin(a) * 33, 2.2, 4, a + Math.PI / 2);
    ctx.fill();
  }

  for (const part of b.parts) {
    const r = part.core ? 20 : 14;
    ellipse(ctx, part.dx, part.dy, r + 1);
    if (part.hp <= 0) {
      paint(ctx, "#4a1016", "#22070a");
      continue;
    }
    paint(ctx, part.core ? "#3d4654" : "#2c1a16", "#14090a");
    const glow = part.core
      ? ["#ffcf3d", "#fff3a8", "#ffffff"]
      : ["#8ee04a", "#c8ff7a", "#c8ff7a"];
    ctx.fillStyle = glow[Math.floor(tick / 8) % 3];
    ellipse(ctx, part.dx, part.dy, r * 0.6);
    ctx.fill();
  }
  ctx.restore();
}

// ── 플레이어 ──────────────────────────────────────────────────

const HULL = [0, -27, 4, -15, 6, -5, 23, 9, 24, 15, 9, 13, 6, 18, -6, 18, -9, 13, -24, 15, -23, 9, -6, -5, -4, -15];

/** 넓은 화면에서도 눈에 띄도록 기체를 키워 그린다 (피격 판정은 그대로 작다) */
const SHIP_SCALE = 1.5;

export function drawShip(
  ctx: Ctx,
  ship: { x: number; y: number; bank: number },
  power: PowerState,
  tick: number,
): void {
  const squash = 1 - Math.abs(ship.bank) * 0.25;

  ctx.save();
  ctx.translate(ship.x + 20, ship.y + 28);
  ctx.scale(squash * SHIP_SCALE * 0.85, SHIP_SCALE * 0.85);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  polygon(ctx, HULL);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.bank * 0.1);
  ctx.scale(squash * SHIP_SCALE, SHIP_SCALE);
  ctx.lineJoin = "round";

  // 어떤 지형 위에서도 구분되도록 밝은 테두리를 먼저 깐다
  polygon(ctx, HULL);
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 5;
  ctx.stroke();

  // 엔진 불꽃: 속도 강화 단계만큼 길어진다
  const length = 13 + power.speed * 6 + (tick % 4 < 2 ? 4 : 0);
  for (const x of [-4.5, 4.5]) {
    const flame = ctx.createLinearGradient(0, 16, 0, 18 + length);
    flame.addColorStop(0, "#ffffff");
    flame.addColorStop(0.3, "#5fe3ff");
    flame.addColorStop(1, "rgba(40,90,255,0)");
    ctx.fillStyle = flame;
    polygon(ctx, [x - 3.5, 17, x + 3.5, 17, x, 18 + length]);
    ctx.fill();
  }

  // 날개와 동체
  const metal = ctx.createLinearGradient(-24, 0, 24, 0);
  metal.addColorStop(0, "#6f86a8");
  metal.addColorStop(0.42, "#f4f8ff");
  metal.addColorStop(0.58, "#dfe8f5");
  metal.addColorStop(1, "#566b8c");
  polygon(ctx, HULL);
  paint(ctx, metal, "#141c2b", 2);

  for (const side of [-1, 1]) {
    // 붉은 날개 띠, 패널 라인, 수직 꼬리날개
    polygon(ctx, [side * 13, 1, side * 23, 9, side * 24, 15, side * 18, 14]);
    ctx.fillStyle = "#e5303a";
    ctx.fill();
    ctx.strokeStyle = "rgba(20,28,43,.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(side * 6, -3);
    ctx.lineTo(side * 9, 12);
    ctx.stroke();
    polygon(ctx, [side * 7, 8, side * 10, 13, side * 10, 21, side * 7, 18]);
    paint(ctx, "#2b4d8f", "#141c2b", 1);

    // 사격 강화 단계에 따라 포신이 늘어난다
    if (power.shot >= 2) {
      ctx.fillStyle = "#ffcf3d";
      ctx.fillRect(side * 13 - 1.3, -8, 2.6, 12);
    }
    if (power.shot >= 3) {
      ctx.fillStyle = "#ff8a2a";
      ctx.fillRect(side * 20 - 1.3, -2, 2.6, 12);
    }
  }

  ctx.fillStyle = "#e5303a";
  polygon(ctx, [0, -27, 3, -18, -3, -18]);
  ctx.fill();

  // 조종석
  const glass = ctx.createLinearGradient(0, -13, 0, 4);
  glass.addColorStop(0, "#c9f6ff");
  glass.addColorStop(0.45, "#2ea3ee");
  glass.addColorStop(1, "#0b2f6e");
  ellipse(ctx, 0, -5, 3.2, 8.5);
  paint(ctx, glass, "#141c2b", 1.2);
  ctx.restore();

  if (power.shield) {
    ctx.strokeStyle = "rgba(110,255,190," + (0.6 + Math.sin(tick / 6) * 0.25) + ")";
    ctx.fillStyle = "rgba(90,255,180,.12)";
    ctx.lineWidth = 2.5;
    ellipse(ctx, ship.x, ship.y, 46);
    ctx.fill();
    ctx.stroke();
  }
}

// ── 아이템 ────────────────────────────────────────────────────

export function drawItem(ctx: Ctx, item: Item): void {
  const { label, color } = ITEM_STYLE[item.kind];
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.fillStyle = "rgba(255,255,255," + (0.2 + Math.abs(Math.sin(item.age / 10)) * 0.3) + ")";
  ellipse(ctx, 0, 0, 18);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-12, -12, 24, 24, 7);
  paint(ctx, color, "#fff", 2.5);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 16px Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, 1);
  ctx.restore();
}
