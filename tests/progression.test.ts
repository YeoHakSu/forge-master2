import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  stats,
  validate,
  upgradeCost,
  spawn,
  questValue,
  questReward,
  claim,
  hammerCap,
} from "../src/engine/world.ts";
import { away, tick } from "../src/engine/loop.ts";
import { forge, resolveLoot, improve } from "../src/engine/forge.ts";
import {
  summon,
  equipUnit,
  activity,
  step,
  tech,
} from "../src/engine/growth.ts";
import { quests, odds } from "../src/data/gameData.ts";
test("100 beginner runs reach Bronze, Lv.4 and ten summons inside 180 seconds", () => {
  let slowest = 0;
  for (let run = 0; run < 100; run++) {
    const g = fresh(0);
    let now = 0;
    for (let i = 1; i <= 900; i++) {
      now = i * 200;
      tick(g, 0.2, now);
      if (i % 25 === 0 && g.forged < 8) {
        forge(g);
        resolveLoot(g, true);
      }
      if (i % 50 === 0 && g.level < 4 && g.gold >= upgradeCost(g))
        improve(g, now);
      if (i === 75) {
        summon(g, "skills", 10);
        g.skills.forEach((x, i) => {
          if (x.level) equipUnit(g, "skills", i);
        });
      }
      if (quests[g.quest] && questValue(g) >= quests[g.quest].target) claim(g);
      if (g.era && g.pulls.skills === 10) break;
    }
    assert.ok(
      g.era >= 1 && g.level >= 4 && g.pulls.skills === 10 && now < 180000,
    );
    slowest = Math.max(slowest, now);
  }
  console.log("Slowest Bronze evolution:", slowest / 1000, "seconds");
});
test("odds normalize, guaranteed hero, forge payment, sale and equip", () => {
  for (const l of [1, 4, 25, 500])
    assert.ok(Math.abs(odds(l).reduce((a, b) => a + b) - 1) < 1e-10);
  const g = fresh();
  for (let i = 0; i < 7; i++) {
    forge(g);
    if (i === 6) assert.ok(g.loot[0].grade >= 3);
    resolveLoot(g, i === 6);
  }
  assert.equal(g.hammers, 23);
  assert.ok(g.xp > 0 && g.gear.some(Boolean));
});
test("auto pauses on a protected roll, boss failure farms prior wave", () => {
  const g = fresh();
  g.auto = true;
  g.filter = 0;
  tick(g, 0.4, 400);
  assert.equal(g.auto, false);
  assert.equal(g.loot.length, 1);
  g.stage = 10;
  spawn(g);
  g.fight.elapsed = 29.9;
  tick(g, 0.2, 600);
  assert.equal(g.stage, 9);
  assert.ok(g.farm);
});
test("capped offline payout is not awarded twice", () => {
  const g = fresh(100);
  away(g, 100 + 86400000);
  assert.equal(g.offline, 43200);
  assert.equal(g.hammers, hammerCap(g));
  const gold = g.gold;
  away(g, g.saved);
  assert.equal(g.gold, gold);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(g))), g);
  assert.throws(() => validate({ version: 2 }));
  assert.throws(() => validate({ ...g, gear: [] }));
});
test("dungeon, board settlement, research prerequisite and upgrade timer", () => {
  const g = fresh();
  tech(g, 2);
  assert.equal(g.research[2], 0);
  tech(g, 0);
  assert.equal(g.research[0], 1);
  activity(g, 0);
  assert.equal(g.dungeonKeys[0], 2);
  for (let i = 0; i < 155; i++) tick(g, 0.2, i * 200);
  assert.equal(g.activity, null);
  assert.ok(g.gold > 100);
  step(g, -1);
  step(g, (g.stepTrap + 1) % 3);
  const pot = g.pot,
    before = g.gems;
  step(g, 3);
  assert.equal(g.gems, before + pot);
  g.gold = 100000;
  g.level = 5;
  improve(g, 1000);
  assert.ok(g.forgeEnd > 1000);
  tick(g, 0.2, g.forgeEnd);
  assert.equal(g.level, 6);
  assert.ok(stats(g).atk >= 20);
});

test('zombie rewards track kills; guardians grant eggs and stones; league promotes once',()=>{
 const g=fresh()
 activity(g,1);for(let i=0;i<160;i++)tick(g,.2,i*200)
 assert.ok(g.gems>500);assert.equal(g.dungeonKeys[1],2)
 const x=fresh();activity(x,2);for(let i=0;i<160;i++)tick(x,.2,i*200)
 assert.equal(x.petStage,2);assert.equal(x.eggs,2);assert.equal(x.stones,5)
 x.rating=75;activity(x,3,0);x.activity!.enemy=1
 for(let i=0;i<10&&x.activity;i++)tick(x,.2,40000+i*200)
 assert.equal(x.tierClaim,1);assert.equal(x.rating,100)
})
test('research bonuses and equipped pets, mounts, unequipped skill ownership affect stats',()=>{
 const g=fresh(),base=stats(g)
 g.skills[0].level=1;assert.ok(stats(g).hp>base.hp)
 g.pets[2].level=1;equipUnit(g,'pets',2);assert.ok(stats(g).crit>base.crit)
 g.mounts[3].level=1;equipUnit(g,'mounts',3);assert.ok(stats(g).atk>base.atk*1.3)
 const before=stats(g).critDmg;g.research[7]=1;assert.ok(stats(g).critDmg>before)
})
test('offline timers settle once, keys recharge individually at ten minutes',()=>{
 const g=fresh(0);activity(g,0);g.activity=null;g.forgeEnd=100;g.hatch=100;away(g,600000)
 assert.equal(g.level,2);assert.equal(g.hatch,0);assert.equal(g.pulls.pets,1);assert.equal(g.dungeonKeys[0],3)
})


test("CP includes secondary stats and old saves remain valid", async () => {
  const { cp, setBonus, itemPerk } = await import("../src/engine/world.ts");
  const g = fresh(), s = stats(g);
  for (const k of ["speed", "drain", "dodge", "skill"] as const)
    assert.ok(cp({...s, [k]: .2}) > cp(s), k);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(g))), g);
  g.era=2; g.cleared=12;
  for(let i=0;i<3;i++) g.gear[i]={slot:i,grade:4,level:4,era:2,stats:{...s}};
  assert.equal(setBonus(g), .06);
  assert.equal(itemPerk(g.gear[0]!)?.key, "atk");
});
test("stage cap stays loadable and league difficulty does not follow equipment", async () => {
  const { MAX_STAGE } = await import("../src/engine/world.ts");
  const { rivalCP } = await import("../src/engine/growth.ts");
  const g=fresh(); const before=rivalCP(g,0);
  g.xp=1000000; assert.equal(rivalCP(g,0),before);
  g.stage=MAX_STAGE; spawn(g); g.fight.enemy=0;
  tick(g,.2,200); assert.equal(g.stage, MAX_STAGE); assert.ok(g.farm);
  validate(JSON.parse(JSON.stringify(g)));
});


test("legacy collection, pity, daily and weekly reward cannot double claim",async()=>{const {ensureLegacy,discover,albumBonus,claimLogin,claimDaily,claimDailyChest,claimWeekly,recordProgress}=await import("../src/engine/legacy.ts");const g=fresh();const l=ensureLegacy(g);g.legacy!.pity=39;forge(g);assert.ok(g.loot[0].grade>=4);assert.equal(l.pity,0);const it=g.loot[0];const count=l.album.length;discover(g,it);assert.equal(l.album.length,count);resolveLoot(g,false);assert.equal(l.album.length,count);const gems=g.gems;claimLogin(g);claimLogin(g);assert.equal(g.gems,gems+30);l.daily=[15,30,1];[0,1,2].forEach(i=>claimDaily(g,i));claimDailyChest(g);const after=g.gems;claimDailyChest(g);assert.equal(g.gems,after);l.weekDays=3;claimWeekly(g);claimWeekly(g);assert.equal(g.gems,after+200);recordProgress(g);assert.ok(l.bestCP>0);assert.deepEqual(validate(JSON.parse(JSON.stringify(g))),g);assert.ok(albumBonus(g)>=0);});

test("guide reward preview matches claim at a nearly full hammer reserve", () => {
  const g = fresh(0);
  g.forged = 3;
  g.hammers = hammerCap(g) - 1;
  const reward = questReward(g)!;
  const before = {gold:g.gold,gems:g.gems,hammers:g.hammers,points:g.points,keys:g.keys};
  claim(g);
  assert.equal(reward.hammers, 1);
  for (const key of Object.keys(before) as (keyof typeof before)[])
    assert.equal(g[key] - before[key], reward[key]);
});
test("guide reward preview neither changes the save nor promises capped keys", () => {
  const g = fresh(0);
  g.quest = 2;
  g.dungeonKeys = g.dungeonKeys.map(() => 3);
  g.hammers = hammerCap(g);
  const before = JSON.stringify(g);
  assert.equal(questReward(g)?.keys, 0);
  assert.equal(questReward(g)?.hammers, 0);
  assert.equal(JSON.stringify(g),before);
});
