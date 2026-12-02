import type { World, Item, LegacyProgress } from "../types/game.ts";
import { cp, stats, hammerCap } from "./world.ts";
export const PITY = 40;
export const albumKey = (it: Item) => it.era*72 + it.slot*9 + it.grade;
export const albumBonus = (g: World) => Math.min(.8, Math.floor((g.legacy?.album.length || 0)/8)*.01);
export const kDay = (now: number) => new Date(now+9*3600000).toISOString().slice(0,10);
export function weekKey(now: number) {
  const d = new Date(now+9*3600000);
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
export function ensureLegacy(g: World, now: number = Date.now()): LegacyProgress {
  if (!g.legacy) g.legacy = {album:[...new Set([...g.gear,...g.loot].filter((x): x is Item => !!x).map(albumKey))],pity:0,bestCP:0,bestStage:g.cleared,days:0,day:"",week:"",weekDays:0,loginClaim:false,daily:[0,0,0],claimed:[],weeklyClaim:false,milestones:[]};
  const l=g.legacy, day=kDay(now), week=weekKey(now);
  if (l.week !== week) { l.week=week; l.weekDays=0; l.weeklyClaim=false; }
  if (l.day !== day) { l.day=day; l.loginClaim=false; l.daily=[0,0,0]; l.claimed=[]; }
  return l;
}
export function discover(g: World, it: Item) {
  const l=g.legacy;
  if (!l) return;
  const k=albumKey(it);
  if (!l.album.includes(k)) l.album.push(k);
}
export function recordProgress(g: World) {
  const l=g.legacy;
  if (!l) return;
  l.bestCP=Math.max(l.bestCP,cp(stats(g)));
  l.bestStage=Math.max(l.bestStage,g.cleared);
}
export const dailyGoals = [{name:"장비 단조",target:15,gems:25},{name:"몬스터 처치",target:30,gems:25},{name:"원정 완료",target:1,gems:40}];
export function claimLogin(g: World) {
  const l=ensureLegacy(g);
  if(l.loginClaim) return;
  l.loginClaim=true;l.days++;l.weekDays++;
  g.gems+=30;g.gold+=Math.max(50, g.level*30);
  g.hammers=Math.min(hammerCap(g),g.hammers+15);
  g.note="출석 보급 · 30젬, 골드, 망치";
}
export function claimDaily(g: World,i:number) {
  const l=ensureLegacy(g);
  const d=dailyGoals[i]; if(!d||l.claimed.includes(i)||l.daily[i]<d.target)return;
  l.claimed.push(i);g.gems+=d.gems;g.points+=1;
  g.note="일일 임무 완료 · "+d.gems+"젬";
}
export function claimDailyChest(g: World) {
  const l=ensureLegacy(g);
  if(l.claimed.length!==3||![0,1,2].every(i=>l.claimed.includes(i)))return;
  l.claimed.push(3);g.gems+=75;g.skillTickets+=3;
  g.note="일일 종합 보상 · 75젬, 소환권 3장";
}
export function claimWeekly(g:World) {
  const l=ensureLegacy(g);
  if(l.weeklyClaim||l.weekDays<3)return;
  l.weeklyClaim=true;g.gems+=200;g.skillTickets+=5;g.eggs+=1;
  g.note="주간 보급 · 200젬, 소환권 5장, 펫 알";
}
export const milestones = [
  ...[100,500,2000,10000,50000,250000,1000000,10000000].map((n,i)=>({id:"cp"+n,name:"최고 전투력",target:n,gems:40+i*20,value:(g:World)=>g.legacy?.bestCP||0})),
  ...[8,24,48,72,120,200,300,450,576].map((n,i)=>({id:"album"+n,name:"장비 도감",target:n,gems:40+i*15,value:(g:World)=>g.legacy?.album.length||0})),
  ...[10,30,60,100,200,500,1000].map((n,i)=>({id:"stage"+n,name:"최고 구역",target:n,gems:50+i*25,value:(g:World)=>g.cleared})),
  ...[50,200,500,1000,3000,10000].map((n,i)=>({id:"forge"+n,name:"누적 단조",target:n,gems:35+i*25,value:(g:World)=>g.forged}))
];
export function claimMilestone(g:World,id:string) {
  const l=ensureLegacy(g);const m=milestones.find(x=>x.id===id);
  if(!m||l.milestones.includes(id)||m.value(g)<m.target)return;
  l.milestones.push(id);g.gems+=m.gems;g.points+=2;g.note="성장 업적 달성 · "+m.name+" "+m.target;
}
export function validateLegacy(raw: unknown): raw is LegacyProgress {
  if(!raw||typeof raw!=="object")return false;
  const x=raw as LegacyProgress;
  const int=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  const set=(v:unknown,max:number,check:(n:any)=>boolean)=>Array.isArray(v)&&v.length<=max&&new Set(v).size===v.length&&v.every(check);
  return set(x.album,576,n=>int(n,575))&&int(x.pity,PITY)&&typeof x.bestCP==="number"&&Number.isFinite(x.bestCP)&&x.bestCP>=0&&int(x.bestStage,1000)&&int(x.days,1000000)&&typeof x.day==="string"&&/^(|\d{4}-\d{2}-\d{2})$/.test(x.day)&&typeof x.week==="string"&&/^(|\d{4}-\d{2}-\d{2})$/.test(x.week)&&int(x.weekDays,7)&&typeof x.loginClaim==="boolean"&&Array.isArray(x.daily)&&x.daily.length===3&&x.daily.every(n=>int(n,1000000000))&&set(x.claimed,4,n=>int(n,3))&&typeof x.weeklyClaim==="boolean"&&set(x.milestones,milestones.length,n=>milestones.some(m=>m.id===n));
}
