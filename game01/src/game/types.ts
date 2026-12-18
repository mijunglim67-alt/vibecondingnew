export type Phase = "title" | "playing" | "paused" | "gameover";

export type AirKind = "ring" | "dart" | "orb" | "wing" | "plate";
export type GroundKind = "pyramid" | "dome" | "tank" | "bunker" | "tower";

export interface Input {
  /** -1 ~ 1 */
  x: number;
  y: number;
  shot: boolean;
  bomb: boolean;
  /** 터치 드래그로 쌓인 이동량(px). 엔진이 사용한 뒤 0으로 되돌린다. */
  dragX: number;
  dragY: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface AirEnemy extends Point {
  kind: AirKind;
  vx: number;
  vy: number;
  r: number;
  age: number;
  /** 종류별 행동 단계 */
  mode: number;
  dead: boolean;
}

export interface GroundEnemy extends Point {
  kind: GroundKind;
  vx: number;
  r: number;
  age: number;
  /** 숨겨진 탑은 폭격으로 드러나기 전까지 true */
  hidden: boolean;
  dead: boolean;
}

export interface Shot extends Point {
  vx: number;
}

export type ItemKind = "shot" | "blast" | "speed" | "shield";

export interface Item extends Point {
  kind: ItemKind;
  age: number;
}

export interface PowerState {
  shot: number;
  blast: number;
  speed: number;
  shield: boolean;
}

export interface Bullet extends Point {
  vx: number;
  vy: number;
}

export interface Bomb {
  from: Point;
  target: Point;
  age: number;
  /** 착탄까지 걸리는 step 수 */
  flight: number;
  onBoss: boolean;
}

export interface Explosion extends Point {
  age: number;
  life: number;
  size: number;
  ground: boolean;
  /** 과일이 터졌을 때의 과즙 색 */
  color?: string;
}

export interface Popup extends Point {
  text: string;
  age: number;
}

export interface BossPart {
  dx: number;
  dy: number;
  hp: number;
  core: boolean;
}

export interface Boss extends Point {
  vx: number;
  vy: number;
  state: "enter" | "fight" | "leave" | "dying";
  stateAge: number;
  parts: BossPart[];
}

export type SoundEvent =
  | "start"
  | "shot"
  | "shotHeavy"
  | "enemyShot"
  | "bomb"
  | "airHit"
  | "groundHit"
  | "clang"
  | "playerHit"
  | "extend"
  | "itemDrop"
  | "powerUp"
  | "shieldBreak"
  | "reveal"
  | "boss"
  | "bossHit"
  | "bossDown"
  | "gameover";

/** React HUD가 구독하는 값 */
export interface Snapshot {
  phase: Phase;
  score: number;
  highScore: number;
  lives: number;
  area: number;
  /** 0 ~ 100 */
  progress: number;
  boss: boolean;
  power: PowerState;
  muted: boolean;
}
