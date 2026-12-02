import { useState } from "react";
import { Trophy, BookOpen, Gift, Target } from "lucide-react";
import { Dialog } from "./Controls";
import { useGameEngine } from "../hooks/useGameEngine";
import { albumBonus, claimDaily, claimDailyChest, claimLogin, claimMilestone, claimWeekly, dailyGoals, milestones } from "../engine/legacy";
import { eras, grades, colors, slots, eraGate, forgeGate } from "../data/gameData";
import { forge } from "../engine/forge";
import { cp, stats } from "../engine/world";
import { num } from "../utils/format";
import Ranking from "./Ranking";
function available(g:ReturnType<typeof useGameEngine>["game"]) {
 const l=g.legacy;if(!l)return 0;
 return Number(!l.loginClaim)+dailyGoals.filter((d,i)=>l.daily[i]>=d.target&&!l.claimed.includes(i)).length+Number(l.claimed.length===3)+Number(l.weekDays>=3&&!l.weeklyClaim)+milestones.filter(m=>m.value(g)>=m.target&&!l.milestones.includes(m.id)).length;
}
export function LegacyButton({open}:{open:()=>void}){
 const {game:g}=useGameEngine();const l=g.legacy;const n=available(g);
 const next=milestones.filter(m=>!l?.milestones.includes(m.id)&&m.value(g)<m.target).sort((a,b)=>b.value(g)/b.target-a.value(g)/a.target)[0];
 return <button className="legacyEntry" onClick={open}><Trophy size={17}/><span><b>성장 기록</b><small>도감 {l?.album.length||0}/576 · 최고 CP {num(l?.bestCP||0)}</small></span><strong>{n?"보상 "+n+"개":next?next.name+" "+Math.floor(next.value(g)/next.target*100)+"%":"도감 · 랭킹"}</strong></button>;
}
export function LegacyHub({close}:{close:()=>void}){
 const {game:g,change}=useGameEngine();const l=g.legacy!;
 const [tab,setTab]=useState(0),[era,setEra]=useState(g.era);
 const unseen=milestones.filter(m=>!l.milestones.includes(m.id));
 const ready=unseen.filter(m=>m.value(g)>=m.target);
 const next=unseen.filter(m=>m.value(g)<m.target).sort((a,b)=>b.value(g)/b.target-a.value(g)/a.target).slice(0,4);
 return <Dialog title="성장 본부" close={close}>
 <div className="legacyHero"><small>나의 최고 전투력</small><h2>{num(l.bestCP)}</h2><span>현재 {num(cp(stats(g)))} · 최고 구역 {l.bestStage} · 누적 출석 {l.days}일</span></div>
 <div className="segments legacyTabs">{["보상","도감","업적","랭킹"].map((x,i)=><button key={x} className={tab===i?"active":""} onClick={()=>setTab(i)}>{x}</button>)}</div>
 {tab===0&&<div className="legacyList">
 <article><Gift size={19}/><div><b>오늘의 접속 보급</b><small>30젬 · 골드 · 망치 최대 15개</small></div><button disabled={l.loginClaim} onClick={()=>change(claimLogin,"level")}>{l.loginClaim?"수령 완료":"받기"}</button></article>
 {dailyGoals.map((d,i)=><article key={d.name}><div><b>{d.name} {Math.min(l.daily[i],d.target)}/{d.target}</b><progress value={Math.min(l.daily[i],d.target)} max={d.target}/><small>{d.gems}젬 · 연구점 1</small></div><button disabled={l.claimed.includes(i)||l.daily[i]<d.target} onClick={()=>change(x=>claimDaily(x,i),"level")}>{l.claimed.includes(i)?"완료":"받기"}</button></article>)}
 <article><Gift size={19}/><div><b>일일 종합 보상</b><small>{l.claimed.filter(i=>i<3).length}/3 · 75젬, 소환권 3장</small></div><button disabled={l.claimed.length!==3} onClick={()=>change(claimDailyChest,"level")}>{l.claimed.includes(3)?"완료":"받기"}</button></article>
 <article><div><b>주간 보급 · 출석 {Math.min(l.weekDays,3)}/3일</b><progress value={Math.min(l.weekDays,3)} max={3}/><small>200젬 · 소환권 5장 · 펫 알 1개</small></div><button disabled={l.weeklyClaim||l.weekDays<3} onClick={()=>change(claimWeekly,"level")}>{l.weeklyClaim?"완료":"받기"}</button></article>
 <small>매일 한국 시간 0시, 매주 월요일 갱신 · 놓친 날에도 기존 기록은 유지됩니다.</small>
 </div>}
 {tab===1&&<><div className="legacyHero"><BookOpen size={20}/><b>{l.album.length}/576 수집 · 영구 공격/체력 +{Math.round(albumBonus(g)*100)}%</b><progress value={l.album.length%8} max={8}/><small>{l.album.length===576?"도감 완성":"다음 영구 보너스까지 "+(8-l.album.length%8)+"개"} · 판매해도 기록 유지</small></div>
 <label>시대 <select value={era} onChange={e=>setEra(+e.target.value)}>{eras.map((e,i)=><option key={e} value={i}>{e}</option>)}</select></label>
 {era<g.era&&<button className="wide" disabled={!g.hammers||!!g.loot.length} onClick={()=>{change(x=>forge(x,false,era));close()}}>과거 시대 장비 단조 · 망치 1개</button>}
 {era>g.era&&<p className="hint">해당 시대로 진화하면 수집할 수 있습니다.</p>}
 <div className="albumGrid"><span/>{grades.map((v,i)=><small style={{color:colors[i]}} key={v}>{v}</small>)}{slots.map((slot,s)=><div className="albumRow" key={slot}><small>{slot}</small>{grades.map((v,i)=>{const found=l.album.includes(era*72+s*9+i);return <span key={v} className={found?"found":""} style={found?{color:colors[i],borderColor:colors[i]}:{}} title={slot+" "+v+(found?" 수집 완료":" 미발견")}>{found?"◆":"·"}</span>})}</div>)}</div>
 <small>업데이트 이전 장비는 현재 장착·대기 중인 장비부터 등록됩니다.</small></>}
 {tab===2&&<div className="legacyList"><small>완료 {l.milestones.length}/{milestones.length}</small>{[...ready,...next].map(m=><article key={m.id}><Target size={18}/><div><b>{m.name} {num(m.target)}</b><progress max={m.target} value={Math.min(m.target,m.value(g))}/><small>{num(m.value(g))}/{num(m.target)} · {m.gems}젬</small></div><button disabled={m.value(g)<m.target} onClick={()=>change(x=>claimMilestone(x,m.id),"level")}>받기</button></article>)}{!ready.length&&!next.length&&<p>모든 성장 업적을 달성했습니다.</p>}</div>}
 {tab===3&&<Ranking best={l.bestCP} stage={l.bestStage} era={g.era}/>}
 </Dialog>;
}
