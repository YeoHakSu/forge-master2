import { extraRoll, forgeSeconds } from "./research.ts";
import {
  mult,
  odds,
  zero,
  materials,
  grades,
  slots,
  forgeGate,
} from "../data/gameData.ts";
import { cp, evolve, stats, upgradeCost } from "./world.ts";
import { PITY, discover } from "./legacy.ts";
import type { World, Item, Stats } from "../types/game.ts";
export function itemTitle(item: Item) {
  const prefix = item.grade >= 4 ? ["태초의", "태양의", "용암의", "왕국의", "증기의", "섬광의", "네온의", "성운의"][item.era] + " " : "";
  return prefix + materials[item.era] + " " + slots[item.slot];
}
export const sale = (item: Item) =>
  Math.ceil(8 * mult[item.grade] * item.level);
export function roll(g: World, random = Math.random, minGrade = 0): Item {
  let pick = random(),
    grade = 0;
  const weights = odds(g.level);
  while (grade < 8 && pick > weights[grade]) pick -= weights[grade++];
  if (g.forged === 7) grade = Math.max(3, grade);
  grade = Math.max(minGrade, grade);
  const slot = Math.floor(random() * 8),
    base = 10 * 1.22 ** g.level * mult[grade] * (0.9 + 0.2 * random());
  const s = zero();
  s.atk = Math.round(base * (slot === 0 ? 1 : 0.32));
  s.hp = Math.round(base * (slot === 2 ? 6 : 2));
  s.def = Math.round(base * (slot === 5 ? 0.8 : 0.2));
  const options: (keyof Stats)[] = [
    "crit",
    "critDmg",
    "speed",
    "drain",
    "dodge",
    "skill",
  ];
  for (
    let i = 0;
    i < (grade >= 6 ? 3 : grade >= 4 ? 2 : grade >= 2 ? 1 : 0);
    i++
  ) {
    const k = options.splice(Math.floor(random() * options.length), 1)[0];
    s[k] = (0.01 + 0.005 * grade) * (["critDmg", "skill"].includes(k) ? 3 : 1);
  }
  return { slot, grade, level: g.level, era: g.era, stats: s };
}
function sell(g: World, item: Item) {
  g.gold += sale(item);
  g.xp += 2 + item.grade * 2;
}
export function forge(g: World, auto = false, archiveEra?: number) {
  if (g.loot.length || g.hammers < 1) return;
  if (archiveEra !== undefined && (auto || !Number.isInteger(archiveEra) || archiveEra < 0 || archiveEra >= g.era)) return;
  const source = archiveEra === undefined ? g : {...g,era:archiveEra,level:Math.min(g.level,forgeGate[archiveEra+1])};
  g.hammers--;
  g.forged++;
  g.serial++;
  if (g.legacy) {g.legacy.daily[0]++; g.legacy.pity=Math.min(PITY,g.legacy.pity+1);}
  let legendary=false;
  for (
    let i = 0, n = Math.random() < extraRoll(g) ? 2 : 1;
    i < n;
    i++
  ) {
    source.forged = g.forged;
    const item = roll(source, Math.random, g.legacy?.pity === PITY && !legendary ? 4 : 0);
    legendary ||= item.grade >= 4;
    discover(g,item);
    // Daily challenges retain their original deterministic roll; campaign only.
    const eraBoost = 1.08 ** item.era;
    for (const key of ["atk", "hp", "def"] as const)
      item.stats[key] = Math.round(item.stats[key] * eraBoost);
    const delta = cp(stats(g, item)) - cp(stats(g));
    const old = g.gear[item.slot];
    const newOption = bonusKeys.some(
      (k) => item.stats[k] > (old?.stats[k] || 0),
    );
    if (item.grade >= 3 || g.eraDrop !== g.era + 1) {
      g.recent = [
        materials[item.era] +
          " " +
          slots[item.slot] +
          " · " +
          grades[item.grade],
        ...(g.recent || []),
      ].slice(0, 4);
    }
    const firstEra = archiveEra === undefined && g.eraDrop !== g.era + 1;
    if (archiveEra === undefined) g.eraDrop = g.era + 1;
    if(auto && g.autoEquip && !g.loot.length && !firstEra && item.grade < g.filter && delta > 0 && !bonusKeys.some(k=>(old?.stats[k]||0)>item.stats[k])) {
      g.loot.push(item);resolveLoot(g,true);continue;
    }
    if (
      auto &&
      !g.loot.length &&
      !old &&
      g.fillEmpty !== false &&
      item.grade < g.filter &&
      !firstEra
    ) {
      g.loot.push(item);
      resolveLoot(g, true);
      continue;
    }
    if (
      auto &&
      item.grade < g.filter &&
      !firstEra &&
      !(newOption && g.protectOption !== false) &&
      delta <= 0 &&
      (!g.filterDrop || delta < 0)
    )
      sell(g, item);
    else {
      g.loot.push(item);
      if (auto) g.resumePending = true;
      g.auto = false;
    }
  }
  if (legendary && g.legacy) g.legacy.pity=0;
}
export function resolveLoot(g: World, equip: boolean) {
  const item = g.loot.shift();
  if (!item) return;
  if (equip) {
    const old = g.gear[item.slot],
      hp = stats(g).hp;
    const before = stats(g);
    if (old) sell(g, old);
    g.gear[item.slot] = item;
    const increase = Math.round(stats(g).atk - before.atk);
    g.note =
      materials[item.era] +
      " " +
      slots[item.slot] +
      " 장착 · 공격 " +
      (increase >= 0 ? "+" : "") +
      increase;
    g.fight.hp = Math.max(
      1,
      Math.min(stats(g).hp, g.fight.hp + stats(g).hp - hp),
    );
  } else sell(g, item);
  if (!g.loot.length && g.resumePending) {
    g.auto = g.autoResume !== false;
    g.resumePending = false;
  }
}
export function improve(g: World, now: number) {
  if (g.forgeEnd) {
    if (g.gems < 25) return;
    g.gems -= 25;
    g.forgeEnd = 0;
    g.level++;
  } else {
    const price = upgradeCost(g);
    if (g.gold < price || g.level >= 500) return;
    g.gold -= price;
    if (g.level >= 5)
      g.forgeEnd =
        now + forgeSeconds(g) * 1000;
    else g.level++;
  }
  evolve(g);
}

export const bonusKeys: (keyof Stats)[] = [
  "speed",
  "dodge",
  "drain",
  "skill",
  "crit",
  "critDmg",
];
