import { prereq, smithCost, research } from "../data/gameData.ts";
import type { World } from "../types/game.ts";
export const RESEARCH_CAP = 10;
export const RESEARCH_GROUPS = [
  { name: "단조", icon: "anvil", ids: [0,1,2,3,4] },
  { name: "보급", icon: "supply", ids: [5,6] },
  { name: "전투", icon: "sword", ids: [7,8,9] },
] as const;

type Lab = Pick<World,"research"|"gold"|"points">;
type Factors = Pick<World,"era"|"level"|"stage"|"research">;
export const hammerRate = (g: Factors, level = g.research[0]) => 1 + .15 * level + (g.era >= 4 ? .2 : 0);
export const hammerLimit = (g: Factors, level = g.research[1]) => 50 + 10 * level;
export const extraRoll = (g: Factors, level = g.research[2]) => .05 * level;
export const forgeCost = (g: Factors, level = g.research[3]) => Math.ceil(smithCost(g.level) * (1 - .04 * level));
export const forgeSeconds = (g: Factors, level = g.research[4]) => g.level < 5 ? 0 : Math.ceil((g.level - 4) * 15 * (1 - .05 * level));
export const killGold = (g: Factors, level = g.research[5]) => Math.round((5 + g.stage * 2) * (1 + .08 * level));
export const awayFactor = (g: Factors, level = g.research[6]) => 1 + .15 * level;
export const criticalResearch = (g: Factors, level = g.research[7]) => .12 * level;
export const bossFactor = (g: Factors, level = g.research[8]) => 1 + .08 * level + (g.era >= 5 ? .15 : 0);
export const petFactor = (g: Factors, level = g.research[9]) => 1 + .12 * level;
export function researchQuote(g: Lab, id: number) {
  if (!Number.isInteger(id) || id < 0 || id >= research.length) return null;
  const level = g.research[id], parent = prereq[id], done = level >= RESEARCH_CAP;
  const locked = parent >= 0 && g.research[parent] < 1;
  const points = done ? 0 : level + 1, gold = points * 25;
  const needPoints = Math.max(0,points - g.points), needGold = Math.max(0,gold - g.gold);
  return { level, parent, done, locked, points, gold, needPoints, needGold, available: !done && !locked && !needPoints && !needGold };
}
export function researchPath(g: Lab,id:number) {
  const chain: number[] = [];
  for(let p=prereq[id];p>=0;p=prereq[p]) if(!g.research[p]) chain.unshift(p);
  return chain;
}
export function researchUnlocks(g: Lab,id:number) {
  return g.research[id] === 0 ? prereq.flatMap((p,i)=>p===id ? [i] : []) : [];
}
const percent = (n:number)=>Number((n*100).toFixed(1))+"%";
const secs = (n:number)=>Number(n.toFixed(2))+"초";
export function researchEffect(g: Factors,id:number,level:number): {label:string;value:string;note:string} {
  switch (id) {
    case 0: return {label:"망치 1개 회복",value:secs(3/hammerRate(g,level)),note:"시대 회복 효과를 포함한 현재 회복 간격"};
    case 1: return {label:"보관 한도",value:hammerLimit(g,level)+"개",note:"기본 50개에 레벨마다 10개 추가"};
    case 2: return {label:"장비 1개 추가 확률",value:percent(extraRoll(g,level)),note:"한 번의 단조에서 장비 2개가 나올 확률"};
    case 3: return {label:"대장간 다음 증축",value:g.level>=500?"대장간 최대":forgeCost(g,level).toLocaleString("ko-KR")+" G",note:"현재 대장간 레벨에서 새 증축을 시작할 때 적용"};
    case 4: return {label:g.level<5?"증축 시간 감소율":"대장간 다음 증축",
      value:g.level<5?percent(.05*level):g.level>=500?"대장간 최대":secs(forgeSeconds(g,level)),
      note:g.level<5?"Lv.5 미만은 즉시 증축됩니다. 감소율은 Lv.5부터 적용":"이미 시작한 증축의 남은 시간은 바꾸지 않음"};
    case 5: return {label:"현재 구역 적 1마리",value:killGold(g,level).toLocaleString("ko-KR")+" G",note:"전투 처치 골드에만 적용"};
    case 6: return {label:"오프라인 수익 배율",value:percent(awayFactor(g,level)), note:"복귀 보상의 골드·숙련 EXP·망치 회복 계산에 적용. 망치는 보관 한도 내 지급"};
    case 7: return {label:"연구 치명 피해 보너스",value:"+"+percent(criticalResearch(g,level)),note:"장비·기본 피해 보너스와 별도로 더해짐"};
    case 8: return {label:"보스전 피해 배율",value:percent(bossFactor(g,level)),note:"시대 효과를 포함한 배율. 일반 적에게는 적용되지 않음"};
    default: return {label:"펫 직접 공격 배율",value:percent(petFactor(g,level)),note:"편성된 펫의 2초 주기 공격에 적용. 펫 편성의 캐릭터 보너스는 그대로"};
  }
}
