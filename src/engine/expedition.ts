import { dungeon, opponentNames } from "../data/gameData.ts";
import type { ExpeditionResult } from "../types/game.ts";

export const expeditionLimit = 30;
export const keyRechargeSeconds = 600;
export const dungeonKeyCap = 3;
export const goldRushRate = 0.55;
export const expeditionGemsPerKill = 8;
export const killsPerTicket = 3;
export const eggGuardStones = 3;

export function expeditionEnemyHP(mode: number, petStage: number, rival: number, kills = 0) {
  switch (mode) {
    case 0: return 1e50; // gold rush measures damage, not a kill target
    case 1: return 40 * 1.22 ** kills;
    case 2: return 160 * 1.5 ** (petStage - 1);
    default: return rival * 1.2;
  }
}

export function expeditionTitle(mode: number, opponent: number) {
  return mode === 3 ? (opponentNames[opponent] ?? "AI 결투") : dungeon[mode];
}

export function remainingSeconds(elapsed: number) {
  return Math.max(0, Math.ceil(expeditionLimit - elapsed));
}

export function keyTimeLabel(elapsed: number) {
  const left = Math.max(0, Math.min(keyRechargeSeconds, Math.ceil(keyRechargeSeconds - elapsed)));
  return Math.floor(left / 60) + "분 " + (left % 60) + "초";
}

export function validExpeditionResult(value: unknown): value is ExpeditionResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const r = value as ExpeditionResult;
  return Number.isInteger(r.mode) && r.mode >= 0 && r.mode < 4 &&
    Number.isInteger(r.opponent) && r.opponent >= 0 && r.opponent < opponentNames.length &&
    ["complete", "defeated", "timeout"].includes(r.outcome) &&
    typeof r.seconds === "number" && Number.isFinite(r.seconds) && r.seconds >= 0 && r.seconds <= expeditionLimit &&
    [r.damage, r.kills, r.enemyLeft, r.gold, r.gems, r.skillTickets, r.eggs, r.stones].every(n => typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 1e100) &&
    Number.isInteger(r.rating) && r.rating >= -8 && r.rating <= 25;
}
