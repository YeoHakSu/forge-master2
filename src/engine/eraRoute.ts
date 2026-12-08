import { eras, eraGate, forgeGate, materials, regions } from "../data/gameData.ts";

export const eraReward = { gems: 75, points: 3 } as const;
type RouteInput = { era: number; level: number; cleared: number; forgeEnd: number };
export function eraRoute(g: RouteInput) {
  const index = g.era + 1;
  if (index >= eras.length) return null;
  const stage = eraGate[index], level = forgeGate[index];
  const stagesLeft = Math.max(0, stage - g.cleared);
  const levelsLeft = Math.max(0, level - g.level);
  const next = stagesLeft > 0 ? "battle" : levelsLeft > 0 ? g.forgeEnd ? "wait" : "forge" : "ready";
  return { index, stage, level, stagesLeft, levelsLeft, next, name: eras[index],
    material: materials[index], region: regions[index], cleared: stage - stagesLeft, upgraded: level - levelsLeft } as const;
}

export function growthDelta(before: number, after: number) {
  if (!Number.isFinite(before) || !Number.isFinite(after) || before <= 0) return null;
  return Math.round((after / before - 1) * 1000) / 10;
}

export function battlePosition(stage: number, cleared: number, farm: boolean, max: number) {
  if (cleared >= max && farm) return { label: "최종 구역 완료", retry: false };
  if (farm) return { label: "반복 사냥 중", retry: stage < max };
  return { label: "자동 원정 진행 중", retry: false };
}
