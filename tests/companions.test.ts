import test from "node:test";
import assert from "node:assert/strict";
import { fresh, stats, validate } from "../src/engine/world.ts";
import { strengthen, summon } from "../src/engine/growth.ts";
import { applyFormation, drawQuote, strengthenQuote, nextDrawMilestone, summarizeDraw } from "../src/engine/companions.ts";

test("full formation changes only an explicitly selected equipped slot", () => {
  const g = fresh();
  g.pets.forEach((unit) => unit.level = 1);
  g.loadout.pets = [0, 1, 2];
  assert.equal(applyFormation(g, "pets", 3), false);
  assert.equal(applyFormation(g, "pets", 3, 4), false);
  assert.equal(applyFormation(g, "pets", 1, 0), false);
  assert.deepEqual(g.loadout.pets, [0, 1, 2]);
  assert.equal(applyFormation(g, "pets", 3, 1), true);
  assert.deepEqual(g.loadout.pets, [0, 3, 2]);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(g))).loadout.pets, [0, 3, 2]);
});

test("formation preview on a copy retains old equipment and preserves passive effects", () => {
  const g = fresh();
  g.skills[0].level = 2;
  g.mounts[0].level = 1;
  const candidate = { ...g, loadout: { ...g.loadout } };
  assert.equal(applyFormation(candidate, "mounts", 0), true);
  assert.ok(stats(candidate).atk > stats(g).atk);
  assert.deepEqual(g.loadout.mounts, []);
  const before = stats(g);
  assert.equal(applyFormation(g, "skills", 0), true);
  assert.deepEqual(stats(g), before);
  assert.equal(applyFormation(g, "skills", 7), false);
  assert.equal(applyFormation(g, "skills", 0), true);
});

test("strengthening quote matches actual currency and supported save limits", () => {
  const g = fresh();
  g.pets[0] = { level: 2, shards: 1 };
  assert.equal(strengthenQuote(g, "pets", 0).remaining, 1);
  strengthen(g, "pets", 0);
  assert.equal(g.pets[0].level, 2);
  g.mounts[0].level = 1;
  const quote = strengthenQuote(g, "mounts", 0);
  assert.equal(quote.currency, "강화석");
  strengthen(g, "mounts", 0);
  assert.equal(g.mounts[0].level, 2);
  assert.equal(g.stones, quote.available - quote.cost);
  g.pets[0] = { level: 100000, shards: 100000 };
  strengthen(g, "pets", 0);
  assert.deepEqual(g.pets[0], { level: 100000, shards: 100000 });
});

test("ten draws use only the quoted currency, with insufficient funds unchanged", () => {
  const g = fresh();
  g.skillTickets = 9;
  g.gems = 449;
  const quoted = drawQuote(g, "skills", 10);
  assert.equal(quoted.missing, 1);
  summon(g, "skills", 10);
  assert.equal(g.pulls.skills, 0);
  g.gems = 450;
  summon(g, "skills", 10);
  assert.equal(g.gems, 0);
  assert.equal(g.skillTickets, 9);
  g.skillTickets = 10;
  summon(g, "skills", 10);
  assert.equal(g.skillTickets, 0);
  assert.equal(g.pulls.skills, 20);
});

test("summon progress and result preserve duplicates and distinguish first acquisition", () => {
  assert.deepEqual(nextDrawMilestone(19), { level: 1, remaining: 1, progress: 19 });
  assert.deepEqual(nextDrawMilestone(20), { level: 2, remaining: 20, progress: 0 });
  assert.deepEqual(nextDrawMilestone(180), { level: 10, remaining: 0, progress: 20 });
  const before = [{ level: 1, shards: 4 }, { level: 0, shards: 0 }, { level: 0, shards: 0 }];
  const after = [{ level: 1, shards: 6 }, { level: 1, shards: 3 }, { level: 0, shards: 0 }];
  assert.deepEqual(summarizeDraw(before, after), [{ index: 0, unlocked: false, shards: 2 },
    { index: 1, unlocked: true, shards: 3 }]);
});
