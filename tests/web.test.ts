import test from "node:test";
import assert from "node:assert/strict";
import { dailyRun } from "../src/engine/daily.ts";
import { fresh } from "../src/engine/world.ts";
import { forge, resolveLoot } from "../src/engine/forge.ts";
test("daily candidates and replay are identical across players and isolated from campaign", () => {
  const a = dailyRun("2026-01-01", "10101010101010101010"),
    b = dailyRun("2026-01-01", "10101010101010101010");
  assert.deepEqual(a.cards, b.cards);
  assert.equal(a.time, b.time);
  assert.equal(a.damage, b.damage);
  assert.notDeepEqual(a.cards, dailyRun("2026-01-02", "").cards);
  assert.throws(() => dailyRun("2026-02-30", ""));
  assert.throws(() => dailyRun("2026-01-01", "12"));
});
test("protected item pauses and resumes only an automatic run", () => {
  const g = fresh();
  g.auto = true;
  g.filter = 0;
  forge(g, true);
  assert.equal(g.auto, false);
  resolveLoot(g, false);
  assert.equal(g.auto, true);
  g.autoResume = false;
  forge(g, true);
  resolveLoot(g, true);
  assert.equal(g.auto, false);
  forge(g);
  resolveLoot(g, false);
  assert.equal(g.auto, false);
});
