import test from "node:test";
import assert from "node:assert/strict";
import {comparison, compareRows} from "../src/engine/gearCompare.ts";
import {zero} from "../src/data/gameData.ts";
import {fresh, stats, cp} from "../src/engine/world.ts";
import {resolveLoot, sale} from "../src/engine/forge.ts";
import type {Item} from "../src/types/game.ts";

function gear(slot:number,era:number,atk=0,crit=0,grade=0):Item {
  return {slot,era,level:10,grade,stats:{...zero(),atk,crit}};
}
test("empty-slot preview never advertises sale of equipped gear",()=>{
  const g=fresh(0), candidate=gear(0,0,7);
  const preview=comparison(g,candidate);
  assert.equal(preview.current,null);
  assert.equal(preview.replacing,0);
  assert.equal(preview.selling,sale(candidate));
  assert.ok(preview.deltaCP>0);
});
test("effective preview includes lost set bonuses, perks and actual equip result",()=>{
  const g=fresh(0); g.era=2;g.cleared=4;
  const old=gear(0,2,12,.05,4), next=gear(0,1,13);
  g.gear[0]=old;g.gear[1]=gear(1,2);g.gear[2]=gear(2,2);
  g.loot=[next];
  const save=JSON.stringify(g), beforeGold=g.gold;
  const preview=comparison(g,next);
  assert.equal(JSON.stringify(g),save);
  assert.equal(preview.oldSet,.06);
  assert.equal(preview.newSet,0);
  assert.equal(preview.oldPerk?.key,"atk");
  assert.equal(preview.newPerk,null);
  assert.equal(preview.replacing,sale(old));
  assert.ok(preview.raw.some(x=>x.key==="atk" && x.delta>0));
  assert.ok(preview.total.some(x=>x.key==="atk" && x.delta<0));
  resolveLoot(g,true);
  assert.equal(cp(stats(g)),preview.afterCP);
  assert.equal(g.gold-beforeGold,preview.replacing);
});
test("comparison preserves lost and unchanged item options but suppresses float noise",()=>{
  const a={...zero(),hp:10,crit:.1+.2,drain:.02}, b={...zero(),hp:10,crit:.3};
  assert.deepEqual(compareRows(a,b,true).map(x=>x.key),["drain"]);
  assert.deepEqual(compareRows(a,b,false).map(x=>x.key),["hp","crit","drain"]);
});
