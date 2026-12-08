import { useState } from "react";
import { KeyRound, Trophy, Footprints, ArrowRight, Timer } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { activity, rivalCP, step } from "../engine/growth";
import { cp, stats, tier } from "../engine/world";
import { dungeon, opponentNames, tiers } from "../data/gameData";
import { dungeonKeyCap, eggGuardStones, expeditionEnemyHP, expeditionGemsPerKill, expeditionLimit, expeditionTitle, goldRushRate, keyTimeLabel, killsPerTicket, remainingSeconds } from "../engine/expedition";
import { num } from "../utils/format";
import { Title } from "./Controls";
import type { ExpeditionResult } from "../types/game";

const art = ["treasury", "breach", "nest"];
const tasks = [expeditionLimit + "초 동안 피해 누적", "시간 안에 최대한 많이 처치", expeditionLimit + "초 안에 수호자 격파"];
const reasons = { complete: "원정 완료", defeated: "체력 소진", timeout: "시간 초과" };
function rewards(r: ExpeditionResult) {
  return [
    [r.gold, "골드"], [r.gems, "젬"], [r.skillTickets, "스킬 소환권"],
    [r.eggs, "알"], [r.stones, "강화석"], [r.rating, "RP"],
  ].filter(([n]) => n !== 0) as [number, string][];
}

export default function DungeonLeagueTab({ onForge, onHatch }: { onForge: () => void; onHatch: () => void }) {
  const { game: g, change } = useGameEngine();
  const [category, set] = useState(g.activity?.mode === 3 || g.expeditionResult?.mode === 3 ? 2 : 0);
  const a = g.activity, r = g.expeditionResult;
  const goldRatio = Math.round(goldRushRate * 100);
  const target = a ? expeditionEnemyHP(a.mode, g.petStage, a.mode === 3 ? rivalCP(g, a.opponent) : 0, a.kills) : 0;
  const gateRewards = [`피해량의 ${goldRatio}%만큼 골드`, `처치당 ${expeditionGemsPerKill}젬 · ${killsPerTicket}처치당 소환권 1장`, `알 1개 · 강화석 ${eggGuardStones}개`];
  const resultRewards = r ? rewards(r) : [];
  const retry = r && (r.mode === 3 || g.dungeonKeys[r.mode] > 0);
  function begin(mode: number, opponent = 0) {
    change(x => activity(x, mode, opponent));
    document.getElementById("expedition-top")?.scrollIntoView({ block: "nearest" });
  }
  return (
    <section className="expeditionGate" aria-label="원정 관문">
      <div id="expedition-top">
        <Title over="EXPEDITION GATE" title="원정 관문"
          side={<span className="lv"><KeyRound size={14} aria-hidden="true" /><span>열쇠 {g.keys}/{dungeon.length * dungeonKeyCap}</span></span>} />
      </div>
      <div className="segments" role="group" aria-label="원정 종류">
        {["던전", "디딤돌", "리그"].map((label, i) => <button key={label} aria-pressed={category === i} className={category === i ? "active" : ""} onClick={() => set(i)}>{label}</button>)}
      </div>
      {a && (
        <article className="expReadout" aria-label="진행 중인 원정">
          <div className="expTitle"><h2>{expeditionTitle(a.mode, a.opponent)}</h2><strong><Timer size={16} aria-hidden="true" />{remainingSeconds(a.time)}초 남음</strong></div>
          <progress aria-label="남은 원정 시간" value={Math.max(0, expeditionLimit - a.time)} max={expeditionLimit} />
          <dl className="expMetrics">
            {a.mode === 0 ? <><div><dt>누적 피해</dt><dd>{num(a.total)}</dd></div><div><dt>현재 예상 보상</dt><dd>{num(Math.round(a.total * goldRushRate))} 골드</dd></div></>
              : <><div><dt>내 체력</dt><dd>{num(Math.max(0, a.hp))} / {num(stats(g).hp)}</dd></div><div><dt>상대 체력</dt><dd>{num(Math.max(0, a.enemy))} / {num(target)}</dd></div></>}
            {a.mode === 1 && <><div><dt>처치</dt><dd>{a.kills}마리</dd></div><div><dt>현재 예상 보상</dt><dd>{a.kills * expeditionGemsPerKill}젬 · 소환권 {Math.floor(a.kills / killsPerTicket)}장</dd></div></>}
          </dl>
        </article>
      )}
      {!a && r && (
        <article className={"expReadout expReport " + (r.outcome === "complete" ? "won" : "lost")} aria-label="최근 원정 결과">
          <div className="expTitle"><h2>{r.mode === 3 ? (r.outcome === "complete" ? "결투 승리" : "결투 패배") : reasons[r.outcome]}</h2><span>{r.seconds.toFixed(1)}초</span></div>
          <p>{expeditionTitle(r.mode, r.opponent)}{r.mode === 1 ? ` · ${r.kills}마리 처치` : ""}{r.mode === 3 && r.outcome !== "complete" ? " · " + reasons[r.outcome] : ""}</p>
          <dl className="expMetrics">
            {r.mode !== 1 && <div><dt>누적 피해</dt><dd>{num(r.damage)}</dd></div>}
            {r.mode >= 2 && r.outcome !== "complete" && <div><dt>남은 상대 체력</dt><dd>{num(r.enemyLeft)}</dd></div>}
            {resultRewards.map(([n, label]) => <div key={label}><dt>{label}</dt><dd>{n > 0 ? "+" : ""}{num(n)}</dd></div>)}
          </dl>
          {!resultRewards.length && <p>획득 보상 없음</p>}
          <div className="expActions">
            {r.outcome !== "complete" && <button onClick={onForge}>장비 점검 <ArrowRight size={15} aria-hidden="true" /></button>}
            {r.mode === 2 && r.eggs > 0 && <button onClick={onHatch}>알 부화하러 가기 <ArrowRight size={15} aria-hidden="true" /></button>}
            {retry && r.mode < 3 && <button onClick={() => begin(r.mode)}>다시 입장 · 열쇠 1개</button>}
            <button aria-label="최근 원정 결과 닫기" onClick={() => change(x => { delete x.expeditionResult; })}>닫기</button>
          </div>
          {!retry && r.mode < 3 && <p>다시 입장하려면 열쇠 충전을 기다려 주세요.</p>}
        </article>
      )}
      {category === 0 && <>
        <p className="expRecharge">{g.dungeonKeys.every(k => k >= dungeonKeyCap) ? "모든 던전 열쇠 충전 완료" : `다음 충전 ${keyTimeLabel(g.keyTime)} · 부족한 던전마다 +1`}</p>
        {dungeon.map((name, i) => (
          <article className={`expGateCard gate${i}`} key={name}>
            <img src={`/expedition/${art[i]}.svg`} alt="" width="72" height="72" />
            <div className="expCardCopy"><h2>{name}</h2><p>{tasks[i]}{i === 2 ? ` · Lv.${g.petStage}` : ""}</p><strong>{gateRewards[i]}</strong></div>
            <div className="expEnter"><small>열쇠 {g.dungeonKeys[i]}/{dungeonKeyCap}</small>
              <button aria-label={`${name} 입장, 열쇠 1개`} disabled={!!a || !g.dungeonKeys[i]} onClick={() => begin(i)}>{a ? "진행 중" : g.dungeonKeys[i] ? "입장" : "충전 대기"}</button></div>
          </article>
        ))}
      </>}
      {category === 1 && (
        <article className="expBoard">
          <h2><Footprints size={20} aria-hidden="true" />별무리 디딤돌</h2>
          <p>발판 세 곳 중 두 곳이 안전합니다. 안전한 곳을 밟으면 상금 ×1.55. 함정을 밟으면 이번 상금은 사라집니다.</p>
          {g.board ? <>
            <p><strong>{g.board} / 10단계</strong> · 지금 정산 <strong>{num(g.pot)}젬</strong> · 성공 시 {num(Math.ceil(g.pot * 1.55))}젬</p>
            <div className="pads">{[0, 1, 2].map(i => <button aria-label={`${i + 1}번 발판 선택`} key={i} onClick={() => change(x => step(x, i))}>◇ {i + 1}</button>)}</div>
            <button className="primary wide" onClick={() => change(x => step(x, 3))}>정산하고 종료 · {num(g.pot)}젬</button>
          </> : <>
            <p>무료 티켓 {g.boardTickets}장{!g.boardTickets && g.gems < 10 ? ` · 입장까지 ${10 - g.gems}젬 부족` : ""}</p>
            <button className="primary wide" disabled={!g.boardTickets && g.gems < 10} onClick={() => change(x => step(x, -1))}>{g.boardTickets ? "무료 티켓으로 입장" : "10젬으로 입장"}</button>
          </>}
        </article>
      )}
      {category === 2 && <>
        <article className="expBoard">
          <h2><Trophy size={20} aria-hidden="true" />{tiers[tier(g)]} 리그 · {g.rating} RP</h2>
          <p>{expeditionLimit}초 AI 대결 · 승리 +25 RP·15젬 / 패배 최대 −8 RP</p><p>내 CP <strong>{num(cp(stats(g)))}</strong> · 상대 CP는 비교용이며 승리를 보장하지 않습니다.</p>
        </article>
        {opponentNames.map((name, i) => <div className="rival expRival" key={name}><span>{name}<small>AI · CP {num(rivalCP(g, i))}</small></span><button aria-label={`${name} AI와 결투`} disabled={!!a} onClick={() => begin(3, i)}>결투</button></div>)}
      </>}
    </section>
  );
}
