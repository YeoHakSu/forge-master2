import { useState } from "react";
import { Anvil, Boxes, Swords, Coins, Hexagon, ChevronRight, Check, Lock, Info } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { effects, research } from "../data/gameData";
import { tech } from "../engine/growth";
import { RESEARCH_CAP, RESEARCH_GROUPS, researchQuote, researchPath, researchUnlocks, researchEffect } from "../engine/research";
import { Dialog, Title } from "./Controls";
const colors = ["#ffcb95","#b8e8c7","#b7ddff"];
const icons = [Anvil, Boxes, Swords];
const fmt = (value:number)=>value.toLocaleString("ko-KR");
const groupOf = (id:number)=>RESEARCH_GROUPS.findIndex((g)=>g.ids.some(i=>i===id));

export default function TechTab() {
  const {game:g, change} = useGameEngine();
  const [filter,setFilter] = useState(-1);
  const [selected,setSelected] = useState<number | null>(null);
  const [onlyReady,setOnlyReady] = useState(false);
  const [notice,setNotice] = useState("");
  const quotes = research.map((_,i)=>researchQuote(g,i)!);
  const completed = quotes.filter(q=>q.done).length;
  const affordable = quotes.filter(q=>q.available).length;
  const quote = selected === null ? null : quotes[selected];
  const pathway = selected === null ? [] : researchPath(g,selected);
  const unlocks = selected === null ? [] : researchUnlocks(g,selected);
  const current = selected === null || !quote ? null : researchEffect(g,selected,quote.level);
  const next = selected === null || !quote || quote.done ? null : researchEffect(g,selected,quote.level+1);
  const open = (id:number)=>{setNotice("");setSelected(id);};
  const purchase = (id:number)=>{
    change((x)=>{
      const before=x.research[id];
      tech(x,id);
      if (x.research[id] > before) setNotice(research[id]+" Lv."+x.research[id]+" 적용 완료");
    },"level");
  };
  const selectedGroup = selected === null ? -1 : groupOf(selected);

  return <>
    <Title over="RESEARCH ARCHIVE" title="기술 연구" side={<span className="lv">완료 {completed}/{research.length}</span>}/>
    <div className="researchWallet" aria-label="연구에 사용하는 재화">
      <span><Hexagon size={16} aria-hidden="true"/> 연구점 <b>{fmt(g.points)}</b></span>
      <span><Coins size={16} aria-hidden="true"/> 골드 <b>{fmt(g.gold)}</b></span>
    </div>
    <p className="hint">비용을 지불하면 즉시 적용됩니다. Lv.1에 도달하면 다음 연구가 열립니다.</p>
    <div className="researchFilters" role="group" aria-label="연구 분류">
      <button aria-pressed={filter===-1} onClick={()=>setFilter(-1)}>전체</button>
      {RESEARCH_GROUPS.map((group,i)=><button key={group.name} aria-pressed={filter===i} onClick={()=>setFilter(i)}>{group.name}</button>)}
    </div>
    <button className="researchOnly" aria-pressed={onlyReady} onClick={()=>setOnlyReady(!onlyReady)}>
      {onlyReady ? <Check size={16}/> : <Info size={16}/>} 가능한 연구만 <b>{affordable}개</b>
    </button>
    {RESEARCH_GROUPS.map((group,gi)=>{
      if(filter >= 0 && filter !== gi) return null;
      const ids=group.ids.filter(id=>!onlyReady || quotes[id].available);
      if (!ids.length) return null;
      const Icon=icons[gi];
      return <section className="researchCluster" key={group.name} style={{borderColor:colors[gi]}}>
        <h2 style={{color:colors[gi]}}><Icon size={18} aria-hidden="true"/>{group.name} <small>{group.ids.filter(id=>!quotes[id].locked).length}/{group.ids.length} 열림</small></h2>
        <div className="researchRows">{ids.map(id=>{
          const q=quotes[id];
          const state=q.done?"완료":q.locked?"잠김":q.available?"연구 가능":"재화 부족";
          const E=q.done?Check:q.locked?Lock:Icon;
          return <button key={id} className="researchEntry" aria-haspopup="dialog" onClick={()=>open(id)}>
            <E aria-hidden="true" size={17} style={{color:colors[gi]}}/>
            <span><b>{research[id]}</b><small>{q.locked ? research[q.parent]+" Lv.1 필요" : effects[id]+" / Lv."}</small></span>
            <span className="researchEntryMeta"><b>Lv.{q.level}/{RESEARCH_CAP}</b><small>{state}</small></span>
            <ChevronRight size={14} aria-hidden="true"/>
          </button>;
        })}</div>
      </section>;
    })}
    {onlyReady && !quotes.some((q,id)=>q.available && (filter===-1||groupOf(id)===filter)) &&
      <p className="researchEmpty">이 분류에서 바로 할 수 있는 연구가 없습니다. <button onClick={()=>{setOnlyReady(false);setFilter(-1);}}>전체 연구 보기</button></p>}
    {selected !== null && quote && current && <Dialog title={research[selected]} close={()=>setSelected(null)}>
      <div className="researchDetail">
        <div className="researchDetailTitle" style={{color:colors[selectedGroup]}}><span>{RESEARCH_GROUPS[selectedGroup]?.name} 연구</span><b>Lv.{quote.level}/{RESEARCH_CAP}</b></div>
        <p><b>{current.label}</b> <span>{current.value}{next?" → "+next.value:""}</span></p>
        <small>{current.note}</small>
        {next && current.value===next.value && <p className="hint">현재 구간에서는 적용 조건이나 반올림으로 표시 수치가 같습니다.</p>}
        {pathway.length>0 && <div className="researchPath">
          <b>먼저 열어야 할 연구</b>
          <ol>{pathway.map(id=><li key={id}><button onClick={()=>open(id)}>{research[id]} Lv.1 <ChevronRight size={14} aria-hidden="true"/></button></li>)}</ol>
        </div>}
        {unlocks.length>0 && <p>Lv.1 달성 시 해금 · <b>{unlocks.map(id=>research[id]).join(" · ")}</b></p>}
        {!quote.done && <dl className="researchPrice">
          <div><dt>연구점</dt><dd>{fmt(quote.points)}점 필요 · {fmt(g.points)}점 보유</dd></div>
          <div><dt>골드</dt><dd>{fmt(quote.gold)} G 필요 · {fmt(g.gold)} G 보유</dd></div>
        </dl>}
        {!quote.done && (quote.needGold>0 || quote.needPoints>0) &&
          <p className="researchMissing">{[quote.needPoints>0 && ("연구점 "+fmt(quote.needPoints)+"점"),quote.needGold>0 && ("골드 "+fmt(quote.needGold)+" G")].filter(Boolean).join(" · ")} 부족</p>}
        <p className="researchNotice" role="status">{notice}</p>
        <div className="actions">
          <button className="primary" disabled={!quote.available} onClick={()=>purchase(selected)}>
            {quote.done ? "최대 레벨 완료" : quote.locked ? "선행 연구 필요" : "Lv."+(quote.level+1)+" 연구"}
          </button>
        </div>
      </div>
    </Dialog>}
  </>;
}
