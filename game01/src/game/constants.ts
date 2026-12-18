/** 논리 해상도(px). 화면 크기와 무관하게 모든 게임 계산은 이 좌표계를 쓴다. */
export const WIDTH = 800;
export const HEIGHT = 600;

/** 시뮬레이션은 고정 60Hz. 아래 속도 값은 모두 px/step 이다. */
export const STEP_MS = 1000 / 60;
export const SCROLL_SPEED = 1;

export const PLAYER_SPEED = 4.2;
export const PLAYER_RADIUS = 8;
export const SHOT_SPEED = 11;
export const SHOT_INTERVAL = 8;

/** 기체와 조준기 사이의 거리 */
export const RETICLE_DISTANCE = 150;
export const BOMB_FLIGHT = 30;
export const BLAST_RADIUS = 18;

/** 파워업 최대 단계. 사격은 단계마다 2 → 4 → 8 → 16발로 늘어난다. 사격은 1단계, 나머지는 0단계에서 시작한다. */
export const MAX_SHOT = 4;
export const MAX_BLAST = 3;
export const MAX_SPEED = 3;
/** 적기를 이만큼 격추할 때마다 아이템이 하나 나온다 */
export const KILLS_PER_ITEM = 7;

/** 한 에어리어의 길이(step). 이 지점을 지나면 보스가 등장한다. */
export const AREA_LENGTH = 3600;
export const BOSS_TIME_LIMIT = 60 * 45;

export const START_LIVES = 3;
export const FIRST_EXTEND = 20000;
export const EXTEND_EVERY = 50000;
