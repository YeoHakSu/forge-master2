import { hammerRate, awayFactor, petFactor, bossFactor, killGold } from "./research.ts";
import {
  enemyATK,
  skillScale,
  skillCooldown,
  catalog,
} from "../data/gameData.ts";
import { keyRechargeSeconds, dungeonKeyCap } from "./expedition.ts";
import { acquire, expeditionTurn } from "./growth.ts";
import { forge } from "./forge.ts";
import { evolve, hammerCap, stats, spawn, MAX_STAGE } from "./world.ts";
import type { World, Hit } from "../types/game.ts";
export function away(g: World, now: number) {
  const seconds = Math.min(43200, Math.max(0, (now - g.saved) / 1000));
  recharge(g, seconds);
  if (seconds >= 30) {
    const efficiency = awayFactor(g),
      gold = Math.floor(seconds * (0.35 + 0.1 * g.cleared) * efficiency),
      xp = Math.floor(seconds * 0.15 * efficiency);
    g.offline = seconds;
    g.offlineLoot = {
      gold,
      hammers: Math.min(
        hammerCap(g) - g.hammers,
        Math.floor((seconds / 3) * efficiency * hammerRate(g)),
      ),
      xp,
    };
    g.gold += gold;
    g.xp += xp;
    g.hammers += g.offlineLoot.hammers;
  } else {
    g.hammerTime += seconds;
    recoverHammers(g);
  }
  deadlines(g, now);
  g.saved = now;
}
function deadlines(g: World, now: number) {
  if (g.forgeEnd && now >= g.forgeEnd) {
    g.level++;
    g.forgeEnd = 0;
    evolve(g);
  }
  if (g.hatch && now >= g.hatch) {
    g.hatch = 0;
    g.note = "부화 완료 · " + acquire(g, "pets");
  }
}
function recharge(g: World, dt: number) {
  g.keyTime += dt;
  const n = Math.floor(g.keyTime / keyRechargeSeconds);
  if (n) {
    g.dungeonKeys = g.dungeonKeys.map((k) => Math.min(dungeonKeyCap, k + n));
    g.keys = g.dungeonKeys.reduce((a, b) => a + b, 0);
  }
  g.keyTime %= keyRechargeSeconds;
}
function recoverHammers(g: World) {
  const period = 3 / hammerRate(g);
  g.hammers = Math.min(
    hammerCap(g),
    g.hammers + Math.floor(g.hammerTime / period),
  );
  g.hammerTime %= period;
}
function hit(g: World, kind: Hit["kind"], amount: number, label = "") {
  g.fight.hit = {
    id: g.fight.hit.id + 1,
    kind,
    amount: Math.round(amount),
    label,
  };
}
export function tick(g: World, dt: number, now: number) {
  g.clock += dt;
  g.guard = Math.max(0, g.guard - dt);
  g.freeze = Math.max(0, g.freeze - dt);
  g.fury = Math.max(0, g.fury - dt);
  g.hammerTime += dt;
  recoverHammers(g);
  recharge(g, dt);
  deadlines(g, now);
  if (g.auto) {
    g.autoTime += dt;
    if (g.autoTime >= 0.4) {
      g.autoTime %= 0.4;
      forge(g, true);
    }
  }
  const s = stats(g),
    f = g.fight,
    boss = !g.activity && g.stage % 10 === 0;
  g.combatTime += dt * (g.fury > 0 ? 1.6 : 1);
  g.petTime += dt;
  let damage = 0;
  let kind: Hit["kind"] = "hit",
    label = "";
  if (g.combatTime >= 0.86 / (1 + Math.min(3, s.speed))) {
    g.combatTime = 0;
    f.swing++;
    const crit = Math.random() < s.crit;
    damage = s.atk * (crit ? 1 + s.critDmg : 1);
    if (crit) kind = "crit";
  }
  if (g.petTime >= 2) {
    g.petTime = 0;
    for (const i of g.loadout.pets)
      damage += s.atk * 0.12 * g.pets[i].level * petFactor(g);
  }
  f.cd = f.cd.map((n) => Math.max(0, n - dt));
  for (const i of g.loadout.skills) {
    if (f.cd[i] > 0) continue;
    damage +=
      s.atk *
      skillScale[i] *
      (1 + 0.15 * (g.skills[i].level - 1)) *
      (1 + s.skill);
    f.cd[i] = skillCooldown[i];
    g.lastSkill = i;
    if (i === 2) g.fury = 2;
    if (i === 4 || i === 10) g.guard = 2;
    if (i === 6 || i === 8) g.freeze = 1.1;
    kind = "skill";
    label = catalog.skills[i].name;
    if (i === 4 || i === 10) {
      if (g.activity)
        g.activity.hp = Math.min(s.hp, g.activity.hp + s.hp * 0.15);
      else f.hp = Math.min(s.hp, f.hp + s.hp * 0.15);
    }
  }
  if (damage) {
    damage *= boss ? bossFactor(g) : 1;
    hit(g, kind, damage, label);
    g.lastHeal = damage * s.drain;
    if (g.activity) g.activity.hp = Math.min(s.hp, g.activity.hp + g.lastHeal);
    else f.hp = Math.min(s.hp, f.hp + g.lastHeal);
  }
  if (g.activity) {
    expeditionTurn(g, dt, damage);
    return;
  }
  const previous = f.elapsed;
  f.elapsed += dt;
  f.enemy -= damage;
  if (f.enemy <= 0) {
    if(g.legacy)g.legacy.daily[1]++;
    g.gold += killGold(g);
    g.xp++;
    g.gems += boss ? 18 : 1;
    if (++g.wave >= 3 || boss) {
      g.wave = 0;
      g.cleared = Math.max(g.stage, g.cleared);
      g.hammers = Math.min(hammerCap(g), g.hammers + 2);
      g.points++;
      if (!g.farm && g.stage < MAX_STAGE) g.stage++;
      else if (g.stage >= MAX_STAGE) {
        g.farm = true;
        g.note = "최종 구역 돌파 · 반복 사냥";
      }
      evolve(g);
    }
    spawn(g);
    return;
  }
  if (Math.floor(f.elapsed / 1.35) > Math.floor(previous / 1.35)) {
    if (Math.random() < s.dodge) hit(g, "miss", 0, "MISS");
    else if (!g.freeze)
      f.hp -=
        Math.max(1, enemyATK(g.stage) - s.def * 0.55) *
        (g.guard > 0 ? 0.5 : 1) *
        (boss && Math.floor(f.elapsed / 1.35) % 4 === 0 ? 1.6 : 1);
  }
  if (f.hp <= 0 || (boss && f.elapsed >= 30)) {
    if (boss) {
      g.stage--;
      g.wave = 0;
      g.farm = true;
      g.note = "보스 도전 실패 · 이전 구역 반복 사냥";
    } else {
      g.note = "체력 소진 · 장비 방어·흡혈 또는 회복 스킬을 강화하세요.";
    }
    spawn(g);
  }
}
