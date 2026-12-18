import { WIDTH } from "./constants";

/**
 * 지형은 (x, worldY)만으로 결정되는 순수 함수다. worldY는 위로 갈수록 커진다.
 * 렌더러(그림)와 엔진(지상 적 배치)이 같은 함수를 쓰므로 항상 일치한다.
 */
export type Biome = "water" | "shore" | "grass" | "forest" | "desert" | "road";

export function hash(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const top = hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u;
  const bottom = hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u;
  return top * (1 - v) + bottom * v;
}

export function biomeAt(x: number, worldY: number): Biome {
  const jitter = (noise(x / 22, worldY / 22) - 0.5) * 26;

  const roadOn = noise(worldY / 800, 51) > 0.45;
  const roadX = WIDTH / 2 - Math.sin(worldY / 300) * WIDTH * 0.28;
  if (roadOn && Math.abs(x - roadX) < 8) return "road";

  const riverX =
    WIDTH / 2 + Math.sin(worldY / 420) * WIDTH * 0.3 + Math.sin(worldY / 170 + 1.3) * 45;
  const riverHalf = (noise(worldY / 600, 7) - 0.3) * 130;
  const fromRiver = Math.abs(x - riverX) + jitter - riverHalf;
  if (riverHalf > 4 && fromRiver < 0) return "water";
  if (riverHalf > 4 && fromRiver < 10) return "shore";

  if (noise(x / 260 + 9, worldY / 420) + jitter / 260 > 0.62) return "desert";
  const trees =
    noise(x / 80, worldY / 80 + 31) * 0.7 + noise(x / 30, worldY / 30) * 0.3;
  return trees > 0.56 ? "forest" : "grass";
}

export function isWater(x: number, worldY: number): boolean {
  return biomeAt(x, worldY) === "water";
}
