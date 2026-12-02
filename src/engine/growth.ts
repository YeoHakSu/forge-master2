import { cap, catalog, drawLevel, prereq } from "../data/gameData.ts";
import { makeRivals, stats, cp, tier } from "./world.ts";
import type { World, Group } from "../types/game.ts";
export function acquire(g: World, k: Group) {
  const exponent = 2.6 - 0.15 * drawLevel(g.pulls[k]),
    i = Math.min(
      g[k].length - 1,
      Math.floor(Math.random() ** exponent * g[k].length),
    ),
    b = g[k][i];
  if (!b.level) b.level = 1;
  else b.shards++;
  g.pulls[k]++;
  if (k === "pets") {
    const band = Math.floor(i / 2);
    if (
      !g.discoveries.includes(band) &&
      g.pets.slice(band * 2, band * 2 + 2).every((v) => v.level)
    ) {
      g.discoveries.push(band);
      g.gems += 60;
    }
  }
  return catalog[k][i].name;
}
export function summon(g: World, k: Group, n: 1 | 10) {
  const ticket = k === "skills" && g.skillTickets >= n,
    price = n === 1 ? 50 : 450;
  if (ticket) g.skillTickets -= n;
  else {
    if (g.gems < price) return;
    g.gems -= price;
  }
  const names = Array.from({ length: n }, () => acquire(g, k));
  g.note = names.join(" · ");
}
export function equipUnit(g: World, k: Group, i: number) {
  if (!g[k][i]?.level) return;
  const a = g.loadout[k];
  if (a.includes(i)) g.loadout[k] = a.filter((n) => n !== i);
  else if (k === "mounts") g.loadout[k] = [i];
  else if (a.length < cap[k]) a.push(i);
  else g.note = "먼저 한 슬롯을 해제하세요.";
}
export function strengthen(g: World, k: Group, i: number) {
  const b = g[k][i];
  if (!b?.level) return;
  const price = b.level;
  if (k === "mounts") {
    if (g.stones < price) return;
    g.stones -= price;
  } else {
    if (b.shards < price) return;
    b.shards -= price;
  }
  b.level++;
}
export function tech(g: World, i: number) {
  const n = g.research[i],
    p = prereq[i];
  if (
    n === undefined ||
    n >= 10 ||
    (p >= 0 && !g.research[p]) ||
    g.points < n + 1 ||
    g.gold < 25 * (n + 1)
  )
    return;
  g.points -= n + 1;
  g.gold -= 25 * (n + 1);
  g.research[i]++;
}
export function activity(g: World, mode: number, i = 0) {
  if (g.activity || mode < 0 || mode > 3) return;
  if (mode < 3) {
    if (g.dungeonKeys[mode] < 1) return;
    g.dungeonKeys[mode]--;
    g.keys--;
  }
  const hp = stats(g).hp,
    enemy =
      mode === 3
        ? rivalCP(g, i) * 1.2
        : mode === 2
          ? 160 * 1.5 ** (g.petStage - 1)
          : mode === 1
            ? 40
            : 1e50;
  g.activity = { mode, time: 0, enemy, total: 0, kills: 0, hp, opponent: i };
}
export function expeditionTurn(g: World, dt: number, damage: number) {
  const a = g.activity;
  if (!a) return;
  a.time += dt;
  a.total += damage;
  a.enemy -= damage;
  if (a.mode === 1 && a.enemy <= 0) {
    a.kills++;
    a.enemy = 40 * 1.22 ** a.kills;
  }
  if (a.mode === 3 || a.mode === 2 || a.mode === 1) {
    const rate =
      a.mode === 3
        ? rivalCP(g, a.opponent) * .16 * (0.85 + Math.random() * 0.3)
        : a.mode === 2
          ? 7 * g.petStage
          : 2 + a.kills;
    a.hp -= rate * dt * (g.guard > 0 ? 0.5 : 1) * (g.freeze > 0 ? 0 : 1);
  }
  if (a.enemy > 0 && a.hp > 0 && a.time < 30) return;
  if (a.mode === 0) {
    const gold = Math.round(a.total * 0.55);
    g.gold += gold;
    g.note = "골드 러시 완료 · " + gold + " 골드";
  }
  if (a.mode === 1) {
    g.gems += a.kills * 8;
    g.skillTickets += Math.floor(a.kills / 3);
    g.note = "침략 방어 · " + a.kills + "마리 처치";
  }
  if (a.mode === 2) {
    if (a.enemy <= 0) {
      g.eggs++;
      g.stones += 3;
      g.petStage++;
      g.note = "수호 성공 · 알 1개와 강화석 3개";
    } else g.note = "수호전 종료 · 보스가 살아남았습니다.";
  }
  if (a.mode === 3) {
    if (a.enemy <= 0) {
      g.rating += 25;
      g.gems += 15;
      g.note = "결투 승리 · +25 RP";
      if (tier(g) > g.tierClaim) {
        g.tierClaim = tier(g);
        g.gems += 100;
        g.note += " · 승급 +100 젬";
      }
    } else {
      g.rating = Math.max(0, g.rating - 8);
      g.note = "결투 패배 · −8 RP";
    }
    g.rivals = makeRivals();
  }
  if(g.legacy && a.mode<3)g.legacy.daily[2]++;
  g.activity = null;
}
export function step(g: World, pad: number) {
  if (pad === -1) {
    if (g.board) return;
    if (g.boardTickets > 0) g.boardTickets--;
    else if (g.gems >= 10) g.gems -= 10;
    else return;
    g.board = 1;
    g.pot = 10;
  } else if (!g.board) return;
  else if (pad === 3) {
    g.gems += g.pot;
    g.note = "정산 +" + g.pot + " 젬";
    g.board = 0;
    g.pot = 0;
    return;
  } else if (pad === g.stepTrap) {
    g.board = 0;
    g.pot = 0;
    g.note = "발판이 무너졌습니다.";
    return;
  } else {
    g.board++;
    g.pot = Math.ceil(g.pot * 1.55);
    if (g.board > 10) {
      step(g, 3);
      return;
    }
  }
  g.stepTrap = Math.floor(Math.random() * 3);
}
export const rivalCP = (g: World, i: number) =>
  Math.round(120 * 1.65 ** Math.min(100, Math.floor(g.rating / 100)) * g.rivals[i]);
