import {
  AREA_LENGTH,
  BLAST_RADIUS,
  BOMB_FLIGHT,
  BOSS_TIME_LIMIT,
  EXTEND_EVERY,
  FIRST_EXTEND,
  HEIGHT,
  KILLS_PER_ITEM,
  MAX_BLAST,
  MAX_SHOT,
  MAX_SPEED,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  RETICLE_DISTANCE,
  SCROLL_SPEED,
  SHOT_INTERVAL,
  SHOT_SPEED,
  START_LIVES,
  WIDTH,
} from "./constants";
import { JUICE } from "./sprites";
import { isWater } from "./terrain";
import type {
  AirEnemy,
  AirKind,
  Bomb,
  Boss,
  BossPart,
  Bullet,
  Explosion,
  GroundEnemy,
  GroundKind,
  Input,
  Item,
  ItemKind,
  Phase,
  Point,
  Popup,
  PowerState,
  Shot,
  SoundEvent,
} from "./types";

const AIR_SCORE: Record<AirKind, number> = {
  ring: 30,
  dart: 50,
  orb: 70,
  wing: 300,
  plate: 0,
};

const GROUND_SCORE: Record<GroundKind, number> = {
  pyramid: 100,
  tank: 200,
  dome: 300,
  bunker: 1000,
  tower: 2000,
};

const AIR_RADIUS: Record<AirKind, number> = {
  ring: 13,
  dart: 12,
  orb: 12,
  wing: 15,
  plate: 20,
};

const RESPAWN_DELAY = 100;
const INVULNERABLE_TIME = 150;
const SHIELD_BREAK_TIME = 70;
const ITEM_SCORE = 500;

/** 사격 단계별 [퍼지는 폭, 바깥쪽 탄의 가로 속도]. 발수는 2의 단계 제곱이다. */
const SHOT_SPREAD: [number, number][] = [
  [6, 0],
  [15, 0.5],
  [22, 1.9],
  [28, 4.2],
];

const ITEM_NAME: Record<ItemKind, string> = {
  shot: "POWER UP",
  blast: "BOMB UP",
  speed: "SPEED UP",
  shield: "SHIELD",
};

const newPower = (): PowerState => ({ shot: 1, blast: 0, speed: 0, shield: false });

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

const within = (a: Point, b: Point, distance: number) =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < distance ** 2;

interface PendingSpawn {
  delay: number;
  kind: AirKind;
  x: number;
}

/** 화면·오디오·DOM을 전혀 모르는 순수 게임 시뮬레이션. step() 한 번이 1/60초다. */
export class Engine {
  phase: Phase = "title";
  score = 0;
  highScore = 0;
  lives = START_LIVES;
  area = 1;
  /** 현재 에어리어에서 진행한 step 수 */
  areaStep = 0;
  /** 누적 스크롤 거리 (화면 아래쪽 끝의 worldY) */
  scroll = 0;
  tick = 0;

  player = {
    x: WIDTH / 2,
    y: HEIGHT - 90,
    alive: true,
    timer: 0,
    invulnerable: 0,
    bank: 0,
  };
  power = newPower();
  items: Item[] = [];
  shots: Shot[] = [];
  bomb: Bomb | null = null;
  air: AirEnemy[] = [];
  ground: GroundEnemy[] = [];
  bullets: Bullet[] = [];
  explosions: Explosion[] = [];
  popups: Popup[] = [];
  boss: Boss | null = null;
  /** 이번 step들에서 발생한 효과음. 호출자가 비운다. */
  sounds: SoundEvent[] = [];

  private kills = 0;
  private shotCooldown = 0;
  private nextExtend = FIRST_EXTEND;
  private waveTimer = 0;
  private groundTimer = 0;
  private pending: PendingSpawn[] = [];
  private random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  get reticle(): Point {
    return { x: this.player.x, y: this.player.y - RETICLE_DISTANCE };
  }

  /** 조준기가 지상 표적(숨겨진 탑 포함) 위에 있는지 */
  get locked(): boolean {
    const r = this.reticle;
    return (
      this.ground.some((g) => within(g, r, g.r + BLAST_RADIUS * 0.6)) ||
      this.bossPartAt(r, 4) !== null
    );
  }

  start(): void {
    this.phase = "playing";
    this.score = 0;
    this.lives = START_LIVES;
    this.area = 1;
    this.areaStep = 0;
    this.nextExtend = FIRST_EXTEND;
    this.waveTimer = 150;
    this.groundTimer = 60;
    this.pending = [];
    this.power = newPower();
    this.kills = 0;
    this.items = [];
    this.shots = [];
    this.bomb = null;
    this.air = [];
    this.ground = [];
    this.bullets = [];
    this.explosions = [];
    this.popups = [];
    this.boss = null;
    this.spawnPlayer();
    this.sounds.push("start");
  }

  togglePause(): void {
    if (this.phase === "playing") this.phase = "paused";
    else if (this.phase === "paused") this.phase = "playing";
  }

  step(input: Input): void {
    if (this.phase === "paused") return;
    this.tick++;
    this.scroll += SCROLL_SPEED;

    if (this.phase === "playing") {
      this.areaStep++;
      this.updatePlayer(input);
      this.updateSpawns();
    }
    input.dragX = 0;
    input.dragY = 0;

    this.updateShots();
    this.updateBomb();
    this.updateGround();
    this.updateAir();
    this.updateBoss();
    this.updateBullets();
    this.updateItems();
    this.updateEffects();
  }

  // ── 플레이어 ────────────────────────────────────────────────

  private spawnPlayer(): void {
    this.player = {
      x: WIDTH / 2,
      y: HEIGHT - 90,
      alive: true,
      timer: 0,
      invulnerable: INVULNERABLE_TIME,
      bank: 0,
    };
  }

  private updatePlayer(input: Input): void {
    const p = this.player;
    if (!p.alive) {
      if (--p.timer > 0) return;
      if (this.lives > 0) {
        this.spawnPlayer();
      } else {
        this.phase = "gameover";
        this.sounds.push("gameover");
      }
      return;
    }

    if (p.invulnerable > 0) p.invulnerable--;

    // 대각선 이동이 더 빨라지지 않도록 정규화
    const length = Math.max(1, Math.hypot(input.x, input.y));
    const speed = PLAYER_SPEED + this.power.speed * 0.6;
    const dx = (input.x / length) * speed + clamp(input.dragX, -30, 30);
    const dy = (input.y / length) * speed + clamp(input.dragY, -30, 30);
    p.x = clamp(p.x + dx, 18, WIDTH - 18);
    p.y = clamp(p.y + dy, 170, HEIGHT - 24);
    p.bank += (clamp(dx / PLAYER_SPEED, -1, 1) - p.bank) * 0.2;

    if (this.shotCooldown > 0) this.shotCooldown--;
    if (input.shot && this.shotCooldown === 0) {
      const [width, maxVx] = SHOT_SPREAD[this.power.shot - 1];
      const count = 2 ** this.power.shot;
      for (let i = 0; i < count; i++) {
        // 왼쪽 끝 -1 ~ 오른쪽 끝 1
        const side = (i / (count - 1)) * 2 - 1;
        this.shots.push({
          x: p.x + side * width,
          y: p.y - 18 + Math.abs(side) * 10,
          vx: side * maxVx,
        });
      }
      this.shotCooldown = SHOT_INTERVAL;
      this.sounds.push(this.power.shot >= 3 ? "shotHeavy" : "shot");
    }

    if (input.bomb && !this.bomb) {
      const target = this.reticle;
      this.bomb = {
        from: { x: p.x, y: p.y },
        target,
        age: 0,
        flight: BOMB_FLIGHT - this.power.blast * 4,
        onBoss: this.overBoss(target),
      };
      this.sounds.push("bomb");
    }
  }

  private killPlayer(): void {
    const p = this.player;
    if (!p.alive || p.invulnerable > 0 || this.phase !== "playing") return;
    if (this.power.shield) {
      this.power.shield = false;
      p.invulnerable = SHIELD_BREAK_TIME;
      this.sounds.push("shieldBreak");
      return;
    }
    // 격추되면 모든 강화가 한 단계씩 내려간다
    this.power.shot = Math.max(1, this.power.shot - 1);
    this.power.blast = Math.max(0, this.power.blast - 1);
    this.power.speed = Math.max(0, this.power.speed - 1);
    p.alive = false;
    p.timer = RESPAWN_DELAY;
    this.lives--;
    this.bullets = [];
    this.explode(p.x, p.y, 46, false, 50);
    this.sounds.push("playerHit");
  }

  // ── 등장 ────────────────────────────────────────────────────

  private updateSpawns(): void {
    for (const s of this.pending) {
      if (--s.delay <= 0) this.spawnAir(s.kind, s.x);
    }
    this.pending = this.pending.filter((s) => s.delay > 0);

    if (this.boss) return;
    if (this.areaStep >= AREA_LENGTH) {
      this.spawnBoss();
      return;
    }

    // 보스 직전에는 화면을 비워 준다
    if (this.areaStep > AREA_LENGTH - 240) return;

    if (--this.waveTimer <= 0) this.spawnWave();
    if (--this.groundTimer <= 0) this.spawnGroundGroup();
  }

  private spawnWave(): void {
    const t = this.areaStep / AREA_LENGTH;
    const kinds: AirKind[] = ["ring", "ring"];
    if (t > 0.2 || this.area > 1) kinds.push("dart", "dart");
    if (t > 0.4 || this.area > 1) kinds.push("orb");
    if (t > 0.55 || this.area > 1) kinds.push("plate");
    if (t > 0.7 || this.area > 2) kinds.push("wing");

    const kind = this.pick(kinds);
    const count = Math.min(
      7,
      (kind === "wing" ? 2 : 4) + Math.floor(this.area / 2),
    );
    const gap = kind === "plate" ? 42 : 24;
    const baseX = 50 + this.random() * (WIDTH - 100);
    for (let i = 0; i < count; i++) {
      // 링은 줄지어, 나머지는 흩어져서 등장
      const x =
        kind === "ring"
          ? baseX + (i - 1) * 14
          : 30 + this.random() * (WIDTH - 60);
      this.pending.push({
        delay: 1 + i * gap,
        kind,
        x: clamp(x, 24, WIDTH - 24),
      });
    }
    this.waveTimer = Math.max(70, 150 - this.area * 10) + this.random() * 40;
  }

  private spawnAir(kind: AirKind, x: number): void {
    const toPlayer = Math.sign(this.player.x - x) || 1;
    // 화면이 넓으므로 멀리서 나온 적일수록 빠르게 다가온다
    const approach = clamp((this.player.x - x) / 130, -2.2, 2.2);
    const speed = 1 + Math.min(0.5, this.area * 0.05);
    const velocity: Record<AirKind, [number, number]> = {
      ring: [approach, 2.7 * speed],
      dart: [approach, 3.1 * speed],
      orb: [toPlayer * 1.2, 2.1 * speed],
      wing: [0, 4 * speed],
      plate: [0, 2.9],
    };
    const [vx, vy] = velocity[kind];
    this.air.push({
      kind,
      x,
      y: -24,
      vx,
      vy,
      r: AIR_RADIUS[kind],
      age: 0,
      mode: 0,
      dead: false,
    });
  }

  private spawnGroundGroup(): void {
    const kinds: GroundKind[] = ["pyramid", "dome", "dome", "tank", "tower"];
    if (this.area > 1 || this.areaStep > AREA_LENGTH / 2) {
      kinds.push("bunker", "tank");
    }
    const kind = this.pick(kinds);
    const count =
      kind === "bunker" || kind === "tower"
        ? 1
        : 1 + Math.floor(this.random() * 3);
    const spacing = 46;
    const startX = 40 + this.random() * (WIDTH - 80 - spacing * (count - 1));

    for (let i = 0; i < count; i++) {
      const x = startX + i * spacing;
      const y = -26 - (i % 2) * 18;
      if (isWater(x, this.worldY(y))) continue;
      this.ground.push({
        kind,
        x,
        y,
        vx: kind === "tank" ? (this.random() < 0.5 ? -0.6 : 0.6) : 0,
        r: kind === "bunker" ? 20 : 14,
        // 같은 무리가 동시에 쏘지 않도록 발사 시점을 흩뜨린다
        age: Math.floor(this.random() * 60),
        hidden: kind === "tower",
        dead: false,
      });
    }
    this.groundTimer = Math.max(30, 58 - this.area * 4) + this.random() * 26;
  }

  // ── 공중전 ──────────────────────────────────────────────────

  private updateShots(): void {
    for (const s of this.shots) {
      s.x += s.vx;
      s.y -= SHOT_SPEED;
    }
    this.shots = this.shots.filter((s) => {
      if (s.y < -20 || s.x < -10 || s.x > WIDTH + 10) return false;
      const hit = this.air.find((e) => !e.dead && within(e, s, e.r + 5));
      if (!hit) return true;
      if (hit.kind === "plate") {
        this.sounds.push("clang");
      } else {
        hit.dead = true;
        this.addScore(AIR_SCORE[hit.kind], hit);
        this.explode(hit.x, hit.y, 24, false, 28, JUICE[hit.kind]);
        if (++this.kills % KILLS_PER_ITEM === 0) this.dropItem(hit);
        this.sounds.push("airHit");
      }
      return false;
    });
    this.air = this.air.filter((e) => !e.dead);
  }

  private updateAir(): void {
    const p = this.player;
    for (const e of this.air) {
      e.age++;
      const dir = Math.sign(p.x - e.x) || 1;
      switch (e.kind) {
        case "ring":
          // 가까워지면 옆으로 도망친다
          if (e.mode === 0 && p.y - e.y < 230) {
            e.mode = 1;
            if (this.random() < 0.3 + this.area * 0.05) this.fireAt(e);
          }
          if (e.mode === 1) {
            e.vx -= dir * 0.11;
            e.vy *= 0.985;
          }
          break;
        case "dart":
          // 접근 → 정지 후 발사 → 위로 이탈
          if (e.mode === 0 && e.y > 170) {
            e.vx *= 0.9;
            e.vy *= 0.9;
            if (e.vy < 0.2) {
              e.mode = 1;
              this.fireAt(e);
            }
          } else if (e.mode === 1) {
            e.vy -= 0.1;
            e.vx -= dir * 0.03;
          }
          break;
        case "orb":
          if (e.age % 55 === 0 && e.age < 300) {
            const angle =
              Math.atan2(p.y - e.y, p.x - e.x) + (this.random() - 0.5) * 1.6;
            const speed = Math.hypot(e.vx, e.vy);
            e.vx = Math.cos(angle) * speed;
            e.vy = Math.sin(angle) * speed;
            if (this.random() < 0.45) this.fireAt(e);
          }
          break;
        case "wing":
          // 급강하 → 감속하며 3연사 → 이탈
          if (e.mode === 0) {
            e.vy *= 0.975;
            if (e.vy < 1) e.mode = 1;
          } else if (e.mode < 4) {
            if (e.age % 22 === 0) {
              this.fireAt(e);
              e.mode++;
            }
          } else {
            e.vx -= dir * 0.08;
            e.vy -= 0.06;
          }
          break;
        case "plate":
          break;
      }
      e.x += e.vx;
      e.y += e.vy;
      if (within(e, p, e.r * 0.8 + PLAYER_RADIUS)) this.killPlayer();
    }
    this.air = this.air.filter(
      (e) => e.y > -60 && e.y < HEIGHT + 40 && e.x > -50 && e.x < WIDTH + 50,
    );
  }

  // ── 지상전 ──────────────────────────────────────────────────

  private updateBomb(): void {
    const b = this.bomb;
    if (!b) return;
    b.age++;
    // 조준 지점은 표적과 함께 움직인다
    if (b.onBoss && this.boss) {
      b.target.x += this.boss.vx;
      b.target.y += this.boss.vy;
    } else {
      b.target.y += SCROLL_SPEED;
    }
    if (b.age < b.flight) return;
    this.bomb = null;

    const part = this.bossPartAt(b.target, BLAST_RADIUS * 0.7);
    if (part && this.boss) {
      part.hp--;
      const at = { x: this.boss.x + part.dx, y: this.boss.y + part.dy };
      this.explode(at.x, at.y, 30, false);
      this.sounds.push("bossHit");
      if (part.hp <= 0) {
        this.addScore(part.core ? 4000 * this.area : 1000, at);
        if (part.core) this.defeatBoss();
      }
      return;
    }

    const blast = BLAST_RADIUS + this.power.blast * 12;
    this.explode(b.target.x, b.target.y, blast + 6, !b.onBoss);
    if (b.onBoss) return;
    for (const g of this.ground) {
      if (!within(g, b.target, g.r + blast)) continue;
      this.addScore(GROUND_SCORE[g.kind], g);
      this.sounds.push("groundHit");
      if (g.hidden) {
        // 첫 폭격은 숨은 탑을 드러내고, 두 번째에 파괴된다
        g.hidden = false;
        this.sounds.push("reveal");
        continue;
      }
      g.dead = true;
      if (g.kind === "bunker" || g.kind === "tower") this.dropItem(g);
      this.explode(g.x, g.y, 34, true);
    }
    this.ground = this.ground.filter((g) => !g.dead);
  }

  private updateGround(): void {
    const interval = Math.max(70, 150 - this.area * 10);
    for (const g of this.ground) {
      g.age++;
      g.y += SCROLL_SPEED;
      if (g.kind === "tank") {
        const ahead = g.x + Math.sign(g.vx) * 16;
        const blocked =
          ahead < 4 || ahead > WIDTH - 4 || isWater(ahead, this.worldY(g.y));
        if (blocked) g.vx = -g.vx;
        else g.x += g.vx;
      }
      // 화면 아래쪽에서는 쏘지 않는다 (피할 틈이 없는 근접탄 방지)
      const canFire =
        g.y > 10 && g.y < HEIGHT * 0.6 && g.age % interval === 0;
      if (!canFire) continue;
      if (g.kind === "dome" || g.kind === "tank") this.fireAt(g);
      if (g.kind === "bunker") {
        for (const spread of [-0.35, 0, 0.35]) this.fireAt(g, spread);
      }
    }
    this.ground = this.ground.filter((g) => g.y < HEIGHT + 40);
  }

  // ── 보스 ────────────────────────────────────────────────────

  private spawnBoss(): void {
    this.boss = {
      x: WIDTH / 2,
      y: -110,
      vx: 0,
      vy: 1.4,
      state: "enter",
      stateAge: 0,
      parts: [
        { dx: 0, dy: 0, hp: 4 + this.area, core: true },
        { dx: -62, dy: -30, hp: 1, core: false },
        { dx: 62, dy: -30, hp: 1, core: false },
        { dx: -62, dy: 34, hp: 1, core: false },
        { dx: 62, dy: 34, hp: 1, core: false },
      ],
    };
    this.sounds.push("boss");
  }

  private updateBoss(): void {
    const b = this.boss;
    if (!b) return;
    b.stateAge++;

    if (b.state === "enter") {
      if (b.y >= 130) this.setBossState(b, "fight");
    } else if (b.state === "fight") {
      b.vx = Math.cos(b.stateAge / 90) * 1.7;
      b.vy = Math.sin(b.stateAge / 60) * 0.25;
      this.bossFire(b);
      if (b.stateAge > BOSS_TIME_LIMIT) this.setBossState(b, "leave");
    } else if (b.state === "leave") {
      b.vx = 0;
      b.vy -= 0.04;
      if (b.y < -130) this.nextArea();
    } else {
      b.vx = 0;
      b.vy = 0.4;
      if (b.stateAge % 7 === 0) {
        const x = b.x + (this.random() - 0.5) * 180;
        const y = b.y + (this.random() - 0.5) * 120;
        this.explode(x, y, 40, false);
        this.sounds.push("groundHit");
      }
      if (b.stateAge > 110) this.nextArea();
    }
    b.x += b.vx;
    b.y += b.vy;
  }

  private bossFire(b: Boss): void {
    const interval = Math.max(60, 110 - this.area * 8);
    b.parts.forEach((part, i) => {
      if (part.hp <= 0) return;
      const at = { x: b.x + part.dx, y: b.y + part.dy };
      if (part.core) {
        if (b.stateAge % (interval * 2) === 0) {
          for (const spread of [-0.5, -0.25, 0, 0.25, 0.5]) {
            this.fireAt(at, spread);
          }
        }
      } else if ((b.stateAge + i * 25) % interval === 0) {
        this.fireAt(at);
      }
    });
  }

  private setBossState(b: Boss, state: Boss["state"]): void {
    b.state = state;
    b.stateAge = 0;
  }

  private defeatBoss(): void {
    if (!this.boss) return;
    this.setBossState(this.boss, "dying");
    this.bullets = [];
    this.sounds.push("bossDown");
  }

  private nextArea(): void {
    this.boss = null;
    if (this.phase !== "playing") return;
    this.area++;
    this.areaStep = 0;
    this.waveTimer = 150;
    this.groundTimer = 40;
  }

  private overBoss(p: Point): boolean {
    const b = this.boss;
    return (
      b !== null &&
      b.state !== "dying" &&
      Math.abs(p.x - b.x) < 100 &&
      Math.abs(p.y - b.y) < 66
    );
  }

  private bossPartAt(p: Point, margin: number): BossPart | null {
    const b = this.boss;
    if (!b || b.state === "dying") return null;
    return (
      b.parts.find(
        (part) =>
          part.hp > 0 &&
          within(
            { x: b.x + part.dx, y: b.y + part.dy },
            p,
            (part.core ? 20 : 14) + margin,
          ),
      ) ?? null
    );
  }

  // ── 아이템 ──────────────────────────────────────────────────

  private dropItem(at: Point): void {
    const { shot, blast, speed, shield } = this.power;
    const kinds: ItemKind[] = [];
    if (shot < MAX_SHOT) kinds.push("shot", "shot");
    if (blast < MAX_BLAST) kinds.push("blast");
    if (speed < MAX_SPEED) kinds.push("speed");
    if (!shield) kinds.push("shield");
    // 전부 최대면 점수용으로 사격 아이템을 준다
    const kind = kinds.length > 0 ? this.pick(kinds) : "shot";
    this.sounds.push("itemDrop");
    this.items.push({
      kind,
      x: clamp(at.x, 30, WIDTH - 30),
      y: Math.max(at.y, 10),
      age: 0,
    });
  }

  private updateItems(): void {
    const p = this.player;
    this.items = this.items.filter((item) => {
      item.age++;
      item.y += 1.5;
      if (p.alive && this.phase === "playing" && within(item, p, 32)) {
        this.collect(item.kind);
        return false;
      }
      return item.y < HEIGHT + 20;
    });
  }

  private collect(kind: ItemKind): void {
    const power = this.power;
    if (kind === "shot") power.shot = Math.min(MAX_SHOT, power.shot + 1);
    if (kind === "blast") power.blast = Math.min(MAX_BLAST, power.blast + 1);
    if (kind === "speed") power.speed = Math.min(MAX_SPEED, power.speed + 1);
    if (kind === "shield") power.shield = true;
    this.addScore(ITEM_SCORE, this.player);
    this.popup(ITEM_NAME[kind], this.player.x, this.player.y - 36);
    this.sounds.push("powerUp");
  }

  // ── 공통 ────────────────────────────────────────────────────

  private fireAt(from: Point, spread = 0): void {
    const p = this.player;
    if (!p.alive || this.phase !== "playing") return;
    if (within(from, p, 70)) return;
    this.sounds.push("enemyShot");
    const speed = Math.min(4.2, 2.5 + this.area * 0.15);
    const angle = Math.atan2(p.y - from.y, p.x - from.x) + spread;
    this.bullets.push({
      x: from.x,
      y: from.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    });
  }

  private updateBullets(): void {
    for (const b of this.bullets) {
      b.x += b.vx;
      b.y += b.vy;
    }
    this.bullets = this.bullets.filter(
      (b) => b.x > -10 && b.x < WIDTH + 10 && b.y > -10 && b.y < HEIGHT + 10,
    );
    if (this.bullets.some((b) => within(b, this.player, PLAYER_RADIUS + 3))) {
      this.killPlayer();
    }
  }

  private updateEffects(): void {
    for (const e of this.explosions) {
      e.age++;
      if (e.ground) e.y += SCROLL_SPEED;
    }
    this.explosions = this.explosions.filter((e) => e.age < e.life);
    for (const p of this.popups) {
      p.age++;
      p.y -= 0.5;
    }
    this.popups = this.popups.filter((p) => p.age < 50);
  }

  private addScore(points: number, at: Point): void {
    this.score += points;
    this.highScore = Math.max(this.highScore, this.score);
    if (points >= 100) this.popup(String(points), at.x, at.y);
    while (this.score >= this.nextExtend) {
      this.lives++;
      this.nextExtend =
        this.nextExtend === FIRST_EXTEND
          ? EXTEND_EVERY
          : this.nextExtend + EXTEND_EVERY;
      this.popup("1UP", this.player.x, this.player.y - 24);
      this.sounds.push("extend");
    }
  }

  private popup(text: string, x: number, y: number): void {
    this.popups.push({ text, x, y, age: 0 });
  }

  private explode(
    x: number,
    y: number,
    size: number,
    ground: boolean,
    life = 28,
    color?: string,
  ): void {
    this.explosions.push({ x, y, size, ground, life, color, age: 0 });
  }

  private worldY(screenY: number): number {
    return this.scroll + HEIGHT - screenY;
  }

  private pick<T>(items: T[]): T {
    return items[Math.floor(this.random() * items.length)];
  }
}
