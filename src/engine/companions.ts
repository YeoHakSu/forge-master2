import { cap, drawLevel } from "../data/gameData.ts";
import type { Group, World } from "../types/game.ts";

export function applyFormation(g: World, group: Group, index: number, replace?: number): boolean {
  if (!g[group][index]?.level) return false;
  const list = g.loadout[group];
  if (replace !== undefined) {
    if (!list.includes(replace) || list.includes(index)) return false;
    g.loadout[group] = list.map((v) => v === replace ? index : v);
    return true;
  }
  if (list.includes(index)) {
    g.loadout[group] = list.filter((v) => v !== index);
    return true;
  }
  if (list.length >= cap[group]) return false;
  g.loadout[group] = [...list, index];
  return true;
}

export function strengthenQuote(g: World, group: Group, index: number) {
  const unit = g[group][index];
  const currency = group === "mounts" ? "강화석" : "조각";
  const available = group === "mounts" ? g.stones : unit?.shards ?? 0;
  const level = unit?.level ?? 0;
  return { currency, available, cost: level, remaining: Math.max(0, level - available),
    offered: level > 0 && level < 100000 && available >= level };
}

export function drawQuote(g: World, group: Group, count: 1 | 10) {
  const ticket = group === "skills" && g.skillTickets >= count;
  const cost = ticket ? count : count === 1 ? 50 : 450;
  const available = ticket ? g.skillTickets : g.gems;
  return { ticket, cost, available, missing: Math.max(0, cost - available) };
}

export function nextDrawMilestone(pulls: number) {
  const level = drawLevel(pulls);
  const remaining = level === 10 ? 0 : 20 - pulls % 20;
  return { level, remaining, progress: remaining ? 20 - remaining : 20 };
}

export function summarizeDraw(before: World[Group], after: World[Group]) {
  return after.flatMap((unit, index) => {
    const unlocked = !before[index].level && unit.level > 0;
    const shards = unit.shards - before[index].shards;
    return unlocked || shards > 0 ? [{ index, unlocked, shards }] : [];
  });
}
