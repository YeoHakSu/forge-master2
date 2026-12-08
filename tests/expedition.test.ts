import test from "node:test";
import assert from "node:assert/strict";
import { fresh, validate } from "../src/engine/world.ts";
import { activity, expeditionTurn, rivalCP } from "../src/engine/growth.ts";
import { expeditionEnemyHP, expeditionLimit, keyTimeLabel, remainingSeconds, validExpeditionResult } from "../src/engine/expedition.ts";
import { away, tick } from "../src/engine/loop.ts";

test("gold test logs an exact, single reward and preserves campaign progress", () => {
  const g = fresh(0);
  const { gold, stage, cleared } = g;
  activity(g, 0);
  assert.deepEqual(g.dungeonKeys, [2,3,3]);
  assert.equal(g.keys, 8);
  expeditionTurn(g, 18, 39);
  assert.equal(g.expeditionResult, undefined);
  expeditionTurn(g, 13, 61);
  assert.equal(g.activity, null);
  assert.equal(g.expeditionResult?.seconds, expeditionLimit);
  assert.equal(g.expeditionResult?.gold, 55);
  assert.equal(g.expeditionResult?.damage, 100);
  assert.equal(g.gold - gold, 55);
  expeditionTurn(g, 30, 999);
  assert.deepEqual([g.stage,g.cleared,g.gold],[stage,cleared,gold+55]);
});

test("zombie run uses current enemy HP target and records rewards even when knocked out", () => {
  const g = fresh();
  const gems = g.gems, tickets = g.skillTickets;
  activity(g, 1);
  for (let i = 0; i < 3; ++i) expeditionTurn(g, .2, expeditionEnemyHP(1, 1, 0, i));
  assert.equal(g.activity?.kills, 3);
  assert.equal(g.activity?.enemy, expeditionEnemyHP(1, 1, 0, 3));
  g.activity!.hp = 1;
  expeditionTurn(g, 1, 0);
  assert.equal(g.expeditionResult?.kills, 3);
  assert.equal(g.expeditionResult?.gems, 24);
  assert.equal(g.expeditionResult?.skillTickets, 1);
  assert.equal(g.gems - gems, 24);
  assert.equal(g.skillTickets - tickets, 1);
});

test("guard timeout, health defeat, and victory are distinct, no premature reward", () => {
  const g = fresh();
  activity(g, 2);
  g.activity!.hp = 1e12;
  expeditionTurn(g, 30, 3);
  assert.equal(g.expeditionResult?.outcome, "timeout");
  assert.equal(g.expeditionResult?.enemyLeft, 157);
  assert.equal(g.expeditionResult?.eggs, 0);
  activity(g, 2);
  g.activity!.hp = 1;
  expeditionTurn(g, 1, 3);
  assert.equal(g.expeditionResult?.outcome, "defeated");
  activity(g, 2);
  assert.equal(g.expeditionResult, undefined);
  expeditionTurn(g, .2, 160);
  assert.equal(g.expeditionResult?.outcome, "complete");
  assert.equal(g.expeditionResult?.eggs, 1);
  assert.equal(g.expeditionResult?.stones, 3);
  assert.equal(g.petStage, 2);
});

test("AI settlement records actual rating loss at floor and promotion gems", () => {
  const g = fresh();
  g.rating = 3;
  activity(g, 3, 2);
  assert.equal(g.activity?.opponent, 2);
  assert.equal(g.activity?.enemy, rivalCP(g, 2) * 1.2);
  g.activity!.hp = 0;
  expeditionTurn(g, .2, 0);
  assert.equal(g.expeditionResult?.rating, -3);
  assert.equal(g.keys, 9);
  g.rating = 290;
  activity(g, 3, 2);
  expeditionTurn(g, .2, g.activity!.enemy);
  assert.equal(g.expeditionResult?.rating, 25);
  assert.equal(g.expeditionResult?.gems, 115);
});

test("missing keys and invalid rivals do not spend or dismiss a prior result; recharge is shared", () => {
  const g = fresh(0);
  activity(g, 0);
  expeditionTurn(g, 30, 75);
  const result = g.expeditionResult;
  g.dungeonKeys = [0,3,1];
  g.keys = 4;
  for (const [mode, i] of [[0,0], [3,99], [.5,0], [3,.5]]) activity(g, mode, i);
  assert.equal(g.activity, null);
  assert.equal(g.expeditionResult, result);
  away(g, 599100);
  assert.equal(keyTimeLabel(g.keyTime), "0분 1초");
  tick(g, .9, 600000);
  assert.deepEqual(g.dungeonKeys,[1,3,2]);
  assert.equal(g.keys, 6);
  assert.equal(remainingSeconds(30.5),0);
});

test("legacy v2 saves and in-flight runs reload; malformed optional reports never wipe progress", () => {
  const g = fresh(0);
  g.gold = 6700;
  const old = validate(JSON.parse(JSON.stringify(g)));
  assert.equal(old.gold, 6700);
  assert.equal(old.expeditionResult, undefined);
  activity(g, 0);
  const resumed = validate(JSON.parse(JSON.stringify(g)));
  assert.equal(resumed.activity?.mode, 0);
  assert.equal(resumed.keys, 8);
  expeditionTurn(resumed, 30, 15);
  const ended = validate(JSON.parse(JSON.stringify(resumed)));
  assert.ok(validExpeditionResult(ended.expeditionResult));
  assert.deepEqual(ended.expeditionResult,resumed.expeditionResult);
  const broken = validate({ ...ended, expeditionResult: { outcome:"complete", gold:"x" } });
  assert.equal(broken.expeditionResult, undefined);
  assert.equal(broken.gold, ended.gold);
});
