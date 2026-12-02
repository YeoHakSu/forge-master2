import { fresh, cp, stats } from "./world.ts";
import { roll } from "./forge.ts";
export function koreaDay() {
  return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
}
export function validDay(s: string | null) {
  return (
    !!s &&
    /^20\d{2}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s &&
    s <= koreaDay()
  );
}
export function dailyRun(day: string, choices: string) {
  if (!validDay(day) || !/^[01]{0,20}$/.test(choices))
    throw Error("유효하지 않은 도전");
  let seed = Number(day.replaceAll("-", "")) ^ 0x84b1;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const g = fresh(0);
  g.level = 4;
  g.era = 1;
  const cards = Array.from({ length: 20 }, (_, i) => {
    g.forged = i + 1;
    return roll(g, random);
  });
  for (let i = 0; i < choices.length; i++)
    if (choices[i] === "1") g.gear[cards[i].slot] = cards[i];
  const s = stats(g);
  let enemy = 2400,
    hp = s.hp,
    time = 0,
    attack = 0;
  while (time < 600 && hp > 0 && enemy > 0) {
    time++;
    attack += 0.1 * (1 + s.speed);
    if (attack >= 0.85) {
      attack -= 0.85;
      const damage = s.atk * (random() < s.crit ? 1 + s.critDmg : 1);
      enemy -= damage;
      hp = Math.min(s.hp, hp + damage * s.drain);
    }
    if (time % 15 === 0 && enemy > 0 && random() >= s.dodge)
      hp -= Math.max(1, 40 - s.def * 0.55);
  }
  return {
    cards,
    g,
    cp: cp(s),
    time: time / 10,
    win: enemy <= 0,
    damage: Math.min(2400, Math.round(2400 - enemy)),
  };
}
