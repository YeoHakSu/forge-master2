import { useState } from "react";
import { Dialog } from "./Controls";
import { Flag, Hammer, ChevronRight, CalendarDays, Check, Clock } from "lucide-react";
import { eras } from "../data/gameData";
import { stageName } from "../utils/format";
import { eraPerks } from "../engine/world";
import { eraReward, eraRoute } from "../engine/eraRoute";
import { useGameEngine } from "../hooks/useGameEngine";
import EraArtwork from "./EraArtwork";
export function EraPath({ forge, battle }: { forge: () => void; battle: () => void }) {
  const { game: g } = useGameEngine(), [open, setOpen] = useState(false);
  const route = eraRoute(g);
  if (!route) return <div className="eraPath routeComplete"><Check size={14}/> 최종 시대 · {eras[g.era]}</div>;
  const wait = route.next === "wait";
  const reason = { battle: g.farm ? "보스 재도전" : "전투로 진척", forge: "대장간 레벨 올리기", wait: "대장간 증축 중", ready: "진화 조건 달성" }[route.next];
  return <div className="eraPath eraRoute">
    <button onClick={() => setOpen(true)} aria-label="시대 진화 조건" aria-haspopup="dialog">
      <EraArtwork index={route.index} className="routeThumb"/>
      <span><small>다음 시대</small><b>{route.name}</b></span>
      <span className="routeMini"><small>{reason}</small><span>구역 {route.cleared}/{route.stage} · 대장간 {route.upgraded}/{route.level}</span></span>
      <ChevronRight size={16} aria-hidden="true"/>
    </button>
    {open && <Dialog title="시대 진화 조건" close={() => setOpen(false)}>
      <EraArtwork index={route.index} className="routeArt"/>
      <h3>{eras[g.era]} → {route.name}</h3>
      <p>{route.region}에서 <b>{route.material} 장비</b>를 단조할 수 있습니다.</p>
      <div className="routeReward"><span>새 시대 효과</span><b>{eraPerks[route.index]}</b></div>
      <p>진화 보상 · {eraReward.gems}젬 + 연구점 {eraReward.points}</p>
      <div className="legacyProgress">
        <label><Flag size={14}/> {stageName(route.stage)} 돌파 · {route.stagesLeft ? route.stagesLeft + "구역 남음" : "달성"}</label>
        <progress aria-label="구역 돌파 진행도" value={route.cleared} max={route.stage}/>
        <label><Hammer size={14}/> 대장간 Lv.{route.level} · {route.levelsLeft ? route.levelsLeft + "레벨 남음" : "달성"}</label>
        <progress aria-label="대장간 레벨 진행도" value={route.upgraded} max={route.level}/>
      </div>
      <div className="actions routeActions">
        {route.stagesLeft > 0 && <button className="primary" onClick={() => { setOpen(false); battle(); }}>{g.farm ? "재도전 버튼 보기" : "현재 전투 보기"}</button>}
        {route.levelsLeft > 0 && <button className={!route.stagesLeft ? "primary" : ""} onClick={() => {setOpen(false); forge();}}>
          {wait && <Clock size={14}/>} {g.forgeEnd ? "남은 증축 시간 보기" : "대장간으로"}
        </button>}
      </div>
      <small>두 조건을 만족하면 자동으로 진화합니다. 장비와 연구는 그대로 유지됩니다.</small>
    </Dialog>}
  </div>;
}
export function FieldDesk() {
  const { game: g } = useGameEngine(),
    [open, setOpen] = useState(false);
  return (
    <div className="fieldDesk">
      <button className="journalOpen" onClick={() => setOpen(true)}>
        원정 수첩 ⓘ
      </button>
      {open && (
        <Dialog title="원정 수첩" close={() => setOpen(false)}>
          <div className="dailyLink">
            <CalendarDays />
            <div>
              <h3>오늘의 대장간</h3>
              <p>망치 20개로 친구의 보스 기록에 도전하세요.</p>
            </div>
            <a href="/?daily=today">도전 ↗</a>
          </div>
          <h3>최근 주요 획득</h3>
          {g.recent?.length ? (
            g.recent.map((s, i) => <p key={i}>◇ {s}</p>)
          ) : (
            <p>첫 시대 장비와 영웅 이상 장비가 여기에 기록됩니다.</p>
          )}
          <small>Space 단조　 E 장착　 S 판매</small>
        </Dialog>
      )}
    </div>
  );
}
