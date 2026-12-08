import { validExpeditionResult } from "./expedition.ts";
import { hammerLimit, forgeCost, criticalResearch } from "./research.ts";
import { eraReward } from "./eraRoute.ts";
import {
  catalog,
  enemyHP,
  groups,
  zero,
  eraGate,
  forgeGate,
  quests,
} from "../data/gameData.ts";
import { albumBonus, validateLegacy } from "./legacy.ts";
import type { World, Item, Stats } from "../types/game.ts";
export const hammerCap = hammerLimit;
export const upgradeCost = forgeCost;
export const tier = (g: World) => Math.min(5, Math.floor(g.rating / 100));
export function makeRivals() {
  return Array.from(
    { length: 5 },
    (_, i) => 0.8 + i * 0.08 + Math.random() * 0.08,
  );
}
export function fresh(now = Date.now()): World {
  const book = (n: number) =>
    Array.from({ length: n }, () => ({ level: 0, shards: 0 }));
  return {
    version: 2,
    saved: now,
    gold: 100,
    gems: 500,
    hammers: 30,
    points: 3,
    keys: 9,
    keyTime: 0,
    hammerTime: 0,
    level: 1,
    xp: 0,
    forged: 0,
    era: 0,
    stage: 1,
    cleared: 0,
    farm: false,
    quest: 0,
    gear: Array(8).fill(null),
    loot: [],
    filter: 3,
    auto: false,
    mute: false,
    skills: book(catalog.skills.length),
    pets: book(catalog.pets.length),
    mounts: book(catalog.mounts.length),
    loadout: { skills: [], pets: [], mounts: [] },
    research: Array(10).fill(0),
    eggs: 1,
    hatch: 0,
    stones: 2,
    tickets: 1,
    rating: 0,
    tierClaim: 0,
    rivals: makeRivals(),
    board: 0,
    pot: 0,
    fight: {
      hp: 160,
      enemy: enemyHP(1),
      target: enemyHP(1),
      elapsed: 0,
      cd: Array(12).fill(0),
      hit: { id: 0, amount: 0, kind: "hit", label: "" },
      swing: 0,
    },
    activity: null,
    note: "",
    offline: 0,
    serial: 0,
    dungeonKeys: [3, 3, 3],
    guard: 0,
    fury: 0,
    freeze: 0,
    wave: 0,
    forgeEnd: 0,
    pulls: { skills: 0, pets: 0, mounts: 0 },
    discoveries: [],
    petStage: 1,
    boardTickets: 1,
    skillTickets: 0,
    stepTrap: -1,
    filterDrop: true,
    offlineLoot: { gold: 0, hammers: 0, xp: 0 },
    clock: 0,
    autoTime: 0,
    combatTime: 0,
    petTime: 0,
    lastSkill: -1,
    lastHeal: 0,
  };
}
export const eraPerks = [
  "기본 단조와 전투",
  "같은 시대 장비 3개 이상: 공격·체력 세트 보너스",
  "전설 이상 장비의 부위별 고유 효과",
  "신화 이상 장비 고유 효과 강화",
  "망치 회복 속도 +20%",
  "보스에게 주는 피해 +15%",
  "편성 스킬 피해 +15%",
  "전체 공격·체력 +15%",
];
export function itemPerk(item: Item) {
  if (item.era < 2 || item.grade < 4) return null;
  const keys = ["atk","crit","hp","speed","dodge","def","skill","drain"] as const;
  const key = keys[item.slot], rate = item.era >= 3 && item.grade >= 5 ? 0.06 : 0.03;
  return { key, rate };
}
export function setBonus(g: World, comparison?: Item) {
  if (g.era < 1 || g.cleared < 4) return 0;
  const gear = g.gear.map((item, i) => comparison?.slot === i ? comparison : item);
  const counts = Array(8).fill(0) as number[];
  for (const item of gear) if (item && item.era >= 1) counts[item.era]++;
  return Math.max(0, ...counts.map(n => n >= 6 ? .15 : n >= 3 ? .06 : 0));
}
export function stats(g: World, comparison?: Item): Stats {
  const s = { ...zero(), atk: 20, hp: 160, def: 4, crit: 0.06, critDmg: 0.5 };
  g.gear.forEach((item, i) => {
    const equipped = comparison?.slot === i ? comparison : item;
    if (equipped)
      for (const k of Object.keys(s) as (keyof Stats)[])
        s[k] += equipped.stats[k];
  });
  const mastery = Math.min(1, Math.floor(Math.sqrt(g.xp / 40)) * 0.02);
  const passive =
    mastery + g.skills.reduce((sum, x) => sum + x.level, 0) * 0.012;
  const mount = g.loadout.mounts.reduce(
    (sum, i) => sum + 0.18 + 0.06 * (i + g.mounts[i].level),
    0,
  );
  s.atk *= 1 + passive + mount + g.discoveries.length * 0.025;
  s.hp *= 1 + passive + mount + g.discoveries.length * 0.035;
  for (const i of g.loadout.pets) {
    const n = g.pets[i].level;
    if (i === 0) s.atk *= 1 + 0.04 * n;
    if (i === 1) s.hp *= 1 + 0.06 * n;
    if (i === 2) s.crit += 0.025 * n;
    if (i === 3) s.speed += 0.035 * n;
    if (i === 4) s.drain += 0.02 * n;
    if (i === 5) s.skill += 0.07 * n;
  }
  if (g.cleared >= 4) {
    const bonus = setBonus(g, comparison) + (g.era >= 7 ? .15 : 0);
    s.atk *= 1 + bonus;
    s.hp *= 1 + bonus;
    for (let i = 0; i < g.gear.length; i++) {
      const it = comparison?.slot === i ? comparison : g.gear[i];
      const perk = it && itemPerk(it);
      if (!perk) continue;
      if (["atk", "hp", "def"].includes(perk.key)) s[perk.key] *= 1 + perk.rate;
      else s[perk.key] += perk.rate;
    }
    if (g.era >= 6) s.skill += .15;
  }
  const collection = albumBonus(g);
  s.atk *= 1 + collection; s.hp *= 1 + collection;
  s.crit = Math.min(0.85, s.crit);
  s.dodge = Math.min(0.6, s.dodge);
  s.drain = Math.min(0.4, s.drain);
  s.critDmg += criticalResearch(g);
  return s;
}
// A heuristic for equipment comparisons, not a guaranteed win probability.
export const cp = (s: Stats) =>
  Math.round(
    s.atk * 2.5 * (1 + s.crit * s.critDmg) * (1 + Math.min(3, s.speed)) * (1 + .45 * s.skill) +
    (s.hp * .25 + s.def * 1.5) * (1 + s.drain * 2) / (1 - Math.min(.6, s.dodge)),
  );
export const MAX_STAGE = 1000;
export function evolve(g: World) {
  while (
    g.era < 7 &&
    g.cleared >= eraGate[g.era + 1] &&
    g.level >= forgeGate[g.era + 1]
  ) {
    g.era++;
    g.gems += eraReward.gems;
    g.points += eraReward.points;
  }
}
export function questValue(g: World) {
  const q = quests[g.quest];
  return q
    ? {
        forged: g.forged,
        worn: g.gear.filter(Boolean).length,
        level: g.level,
        cleared: g.cleared,
        skillPulls: g.pulls.skills,
        petSlots: g.loadout.pets.length,
        era: g.era,
      }[q.key]
    : 0;
}
export function questReward(g: World) {
  if (!quests[g.quest]) return null;
  const n = g.quest + 1;
  return { gold: 45 + n * 4, gems: 35, hammers: Math.max(0, Math.min(4, hammerCap(g) - g.hammers)),
    points: 2, keys: n % 3 === 0 && Math.min(...g.dungeonKeys) < 3 ? 1 : 0 };
}
export function claim(g: World) {
  const q = quests[g.quest];
  if (!q || questValue(g) < q.target) return;
  const reward = questReward(g)!;
  g.quest++;
  g.gold += reward.gold;
  g.gems += reward.gems;
  g.hammers += reward.hammers;
  g.points += reward.points;
  if (reward.keys) {
    const i = g.dungeonKeys.indexOf(Math.min(...g.dungeonKeys));
    g.dungeonKeys[i] = Math.min(3, g.dungeonKeys[i] + 1);
    g.keys = g.dungeonKeys.reduce((a, b) => a + b, 0);
  }
  g.note = "가이드 보상을 받았습니다.";
}
export function spawn(g: World) {
  const hp = enemyHP(g.stage);
  Object.assign(g.fight, { enemy: hp, target: hp, elapsed: 0 });
  g.fight.hp = stats(g).hp;
}
export function validate(raw: unknown): World {
  if (!raw || typeof raw !== "object")
    throw Error("저장 파일 형식이 다릅니다.");
  const g = raw as World,
    template = fresh();
  if (g.legacy !== undefined && !validateLegacy(g.legacy)) throw Error("성장 기록 오류");
  if (
    g.recent !== undefined &&
    (!Array.isArray(g.recent) ||
      g.recent.length > 4 ||
      !g.recent.every((s) => typeof s === "string" && s.length < 160))
  )
    throw Error("획득 기록 오류");
  function shape(a: unknown, b: unknown): boolean {
    if (typeof b === "number")
      return typeof a === "number" && Number.isFinite(a) && Math.abs(a) < 1e100;
    if (Array.isArray(b)) return Array.isArray(a) && a.length <= 256;
    if (b === null) return a === null || typeof a === "object";
    if (typeof b === "object")
      return (
        !!a &&
        typeof a === "object" &&
        Object.entries(b).every(([k, v]) =>
          shape((a as Record<string, unknown>)[k], v),
        )
      );
    return typeof a === typeof b;
  }
  const int = (v: number, min: number, max: number) =>
    Number.isInteger(v) && v >= min && v <= max;
  const item = (x: Item) =>
    x &&
    int(x.slot, 0, 7) &&
    int(x.grade, 0, 8) &&
    int(x.era, 0, 7) &&
    int(x.level, 1, 500) &&
    shape(x.stats, zero()) &&
    Object.values(x.stats).every((n) => n >= 0);
  if (
    !shape(g, template) ||
    g.version !== 2 ||
    !int(g.era, 0, 7) ||
    !int(g.stage, 1, 1000) ||
    !int(g.level, 1, 500) ||
    !int(g.quest, 0, quests.length) ||
    !int(g.filter, 0, 8) ||
    !int(g.wave, 0, 2) ||
    g.gear.length !== 8 ||
    !g.gear.every((x, i) => x === null || (item(x) && x.slot === i)) ||
    !g.loot.every(item) ||
    g.research.length !== 10 ||
    !g.research.every((n) => int(n, 0, 10)) ||
    g.fight.cd.length !== 12 ||
    !g.fight.cd.every((n) => shape(n, 0)) ||
    !g.rivals.every((n) => n >= 0.8 && n <= 1.2) ||
    g.rivals.length !== 5 ||
    !groups.every(
      (k) =>
        g[k].length === catalog[k].length &&
        g[k].every(
          (x) => x && int(x.level, 0, 100000) && int(x.shards, 0, 100000),
        ) &&
        g.loadout[k].every(
          (i) => int(i, 0, g[k].length - 1) && g[k][i].level > 0,
        ),
    ) ||
    ![g.gold, g.gems, g.hammers, g.xp, g.points, g.keys].every((n) => n >= 0)
  )
    throw Error("손상되었거나 지원하지 않는 세이브입니다.");
  if (
    g.dungeonKeys.length !== 3 ||
    !g.dungeonKeys.every((n) => int(n, 0, 3)) ||
    g.loot.length > 2 ||
    g.discoveries.some((n) => !int(n, 0, 2)) ||
    !groups.every(
      (k) =>
        g.loadout[k].length <= { skills: 5, pets: 3, mounts: 1 }[k] &&
        new Set(g.loadout[k]).size === g.loadout[k].length &&
        int(g.pulls[k], 0, 1e10),
    )
  )
    throw Error("수집 데이터 오류");
  if (
    g.activity &&
    (!int(g.activity.mode, 0, 3) || !int(g.activity.opponent, 0, 4))
  )
    throw Error("원정 데이터 오류");
  if (
    g.activity &&
    !shape(g.activity, {
      mode: 0,
      time: 0,
      enemy: 0,
      total: 0,
      kills: 0,
      hp: 0,
      opponent: 0,
    })
  )
    throw Error("전투 기록 오류");
  const restored = structuredClone(g);
  if (!validExpeditionResult(restored.expeditionResult)) delete restored.expeditionResult;
  return restored;
}
