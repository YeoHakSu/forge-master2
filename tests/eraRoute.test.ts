import test from "node:test";
import assert from "node:assert/strict";
import { fresh, evolve, stats, MAX_STAGE } from "../src/engine/world.ts";
import { eraReward, eraRoute, battlePosition, growthDelta } from "../src/engine/eraRoute.ts";
import { forge, resolveLoot, improve } from "../src/engine/forge.ts";
import { tick } from "../src/engine/loop.ts";
import { comparison } from "../src/engine/gearCompare.ts";

test("era route matches real gates and makes either missing requirement explicit", () => {
  const g = fresh();
  assert.deepEqual(eraRoute(g), { index: 1, stage: 4, level: 4, cleared: 0, upgraded: 1, stagesLeft: 4, levelsLeft: 3, next: "battle", name: "청동기", material: "청동", region: "황동 평원" });
  g.cleared = 4;
  assert.equal(eraRoute(g)?.next, "forge");
  g.forgeEnd = 50;
  assert.equal(eraRoute(g)?.next, "wait");
  g.level = 4;
  const gems = g.gems, points = g.points;
  evolve(g); evolve(g);
  assert.equal(g.era, 1);
  assert.equal(g.gems - gems, eraReward.gems);
  assert.equal(g.points - points, eraReward.points);
  assert.equal(eraRoute({ ...g, era: 7 }), null);
});

test("final stage does not show an impossible retry and previews retain negative delta", () => {
  assert.deepEqual(battlePosition(MAX_STAGE, MAX_STAGE, true, MAX_STAGE), { label: "최종 구역 완료", retry: false });
  assert.equal(battlePosition(9, 9, true, MAX_STAGE).retry, true);
  assert.equal(battlePosition(9, 9, false, MAX_STAGE).retry, false);
  assert.equal(growthDelta(20, 17), -15);
  assert.equal(growthDelta(20, 23), 15);
  assert.equal(growthDelta(0, 5), null);
});

test("five deterministic new-save routes still see a real attack gain and Bronze within 40 seconds", () => {
  const original = Math.random;
  try {
    for (const seed of [41,72,111,206,500]) {
      let rng = seed;
      Math.random = () => ((rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296);
      const g = fresh(0), initialAttack = stats(g).atk;
      let first = 0, clear = 0, firstAttack = 0, bronze = 0;
      for (let i = 1; i <= 200; i++) {
        const now = i * 200;
        if (i % 25 === 0 && g.forged < 8) {
          forge(g);
          if (g.loot[0]) resolveLoot(g, comparison(g,g.loot[0]).deltaCP >= 0);
          if (!first && g.gear.some(Boolean)) { first = now/1000; firstAttack = stats(g).atk; }
        }
        if (i % 25 === 0 && g.level < 4) improve(g, now);
        tick(g, .2, now);
        if (!clear && g.cleared) clear = now/1000;
        if (g.era) { bronze = now/1000; break; }
      }
      assert.equal(first, 5);
      assert.equal(clear, 10);
      assert.ok(firstAttack >= initialAttack * 1.2);
      assert.ok(bronze >= 29 && bronze <= 35);
    }
  } finally { Math.random = original; }
});
