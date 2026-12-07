import { useState } from "react";
import { Gem, Boxes, Ticket, Hammer } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { groups, cap, catalog } from "../data/gameData";
import { summon, equipUnit } from "../engine/growth";
import { hammerCap } from "../engine/world";
import { groupName } from "./CompanionTab";
import { drawQuote, nextDrawMilestone, summarizeDraw } from "../engine/companions";
import type { Group } from "../types/game";
import { Dialog, Title } from "./Controls";
export default function SummonTab() {
  const { game: g, change } = useGameEngine();
  const [result, setResult] = useState<{ k: Group; count: number; reward: number; units: ReturnType<typeof summarizeDraw> } | null>(null);
  return (
    <>
      <Title
        over="ASTRAL EXCHANGE"
        title="소환과 교환"
        side={
          <span className="lv">
            <Gem size={13} />
            {g.gems}
          </span>
        }
      />
      <p className="hint">스킬 티켓 {g.skillTickets}장 · 10회 소환이 가능한 만큼 티켓이 없으면 젬만 사용합니다.</p>
      {groups.map((k, i) => {
        const milestone = nextDrawMilestone(g.pulls[k]);
        return (
        <article className={"banner banner" + i} key={k}>
          <div className="sigil">{["✧", "◈", "♞"][i]}</div>
          <small>
            소환 Lv.{milestone.level} · 누적 {g.pulls[k]}회
          </small>
          <h2>{groupName[k]} 소환</h2>
          <p className="crewMilestone">{milestone.remaining
            ? <>다음 소환 레벨까지 {milestone.remaining}회 <progress aria-label="다음 소환 레벨 진행도" max={20} value={milestone.progress} /></>
            : "소환 레벨 최대"}</p>
          <div className="actions">
            {([1, 10] as const).map((n) => {
              const quote = drawQuote(g, k, n);
              return (
                <button key={n} disabled={quote.missing > 0}
                  aria-label={groupName[k] + " " + n + "회 소환 · " + (quote.ticket ? "티켓 " : "젬 ") + quote.cost}
                  onClick={() => change((x) => {
                    const before = x[k].map((u) => ({ ...u }));
                    const discovered = x.discoveries.length;
                    const pulls = x.pulls[k];
                    summon(x, k, n);
                    if (x.pulls[k] > pulls) setResult({ k, count: n, units: summarizeDraw(before, x[k]),
                      reward: 60 * (x.discoveries.length - discovered) });
                  }, "rare")}
                >
                  <span>{n}회 · {quote.ticket ? <Ticket size={13} /> : <Gem size={13} />} {quote.cost}</span>
                  {quote.missing > 0 && <small>{quote.missing}젬 부족</small>}
                </button>
              );
            })}
          </div>
          {g.pulls[k] > 0 &&
            g.loadout[k].length < cap[k] &&
            g[k].some((v, i) => v.level && !g.loadout[k].includes(i)) && (
              <button
                onClick={() =>
                  change((x) => {
                    const found = x[k]
                      .map((v, i) => ({ i, level: v.level }))
                      .filter((v) => v.level && !x.loadout[k].includes(v.i))
                      .sort((a, b) => b.level - a.level || b.i - a.i);
                    const picked = found.slice(0, cap[k] - x.loadout[k].length);
                    picked.forEach((v) => equipUnit(x, k, v.i));
                    x.note =
                      picked.map((v) => catalog[k][v.i].name).join(" · ") +
                      " 편성 완료";
                  })
                }
              >
                빈 자리에 편성 · 기존 편성 유지
              </button>
            )}
        </article>
      ); })}
      {result && <Dialog title={groupName[result.k] + " " + result.count + "회 소환 결과"} close={() => setResult(null)}>
        {result.reward > 0 && <p>펫 도감 완성 보너스 · +{result.reward}젬</p>}
        <ul className="crewPairs">
          {result.units.map(({ index, unlocked, shards }) => <li key={index}>
            <span>{catalog[result.k][index].name}</span>
            <b>{unlocked ? "신규 " : ""}{shards ? "조각 +" + shards : ""}</b>
          </li>)}
        </ul>
        <div className="actions crewActions"><button className="primary" onClick={() => setResult(null)}>결과 확인</button></div>
      </Dialog>}
      <article className="card">
        <h3>
          <Boxes size={16} /> 보급 교환
        </h3>
        <button
          disabled={g.gems < 15 || g.hammers >= hammerCap(g)}
          onClick={() =>
            change((x) => {
              if (x.gems >= 15 && x.hammers < hammerCap(x)) {
                x.gems -= 15;
                x.hammers = Math.min(hammerCap(x), x.hammers + 10);
              }
            })
          }
        >
          <Hammer size={14} /> 망치 최대 10개 · 15젬
        </button>
      </article>
    </>
  );
}
