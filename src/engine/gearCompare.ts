import {statNames, zero} from "../data/gameData.ts";
import {sale} from "./forge.ts";
import {cp, itemPerk, setBonus, stats} from "./world.ts";
import type {Item, Stats, World} from "../types/game.ts";

export const compareRows = (before: Stats, after: Stats, changedOnly: boolean) =>
  (Object.keys(statNames) as (keyof Stats)[]).flatMap((key) => {
    const previous = before[key], next = after[key], raw = next - previous;
    const delta = Math.abs(raw) < 1e-8 ? 0 : raw;
    return (changedOnly ? !delta : !previous && !next) ? [] : [{key, previous, next, delta}];
  });

export function comparison(g: World, next: Item) {
  const current = g.gear[next.slot] || null;
  const before = stats(g), after = stats(g, next);
  const beforeCP = cp(before), afterCP = cp(after);
  return {
    current, next, beforeCP, afterCP, deltaCP: afterCP - beforeCP,
    total: compareRows(before, after, true),
    raw: compareRows(current?.stats ?? zero(), next.stats, false),
    oldPerk: current ? itemPerk(current) : null, newPerk: itemPerk(next),
    oldSet: setBonus(g), newSet: setBonus(g, next),
    selling: sale(next), replacing: current ? sale(current) : 0,
  };
}
