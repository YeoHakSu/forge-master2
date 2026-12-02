import { useState } from "react";
import { KeyRound, Trophy, Footprints } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { activity, rivalCP, step } from "../engine/growth";
import { tier } from "../engine/world";
import { dungeon, opponentNames, tiers } from "../data/gameData";
import { num } from "../utils/format";
import { Title } from "./Controls";
export default function DungeonLeagueTab() {
  const { game: g, change } = useGameEngine(),
    [category, set] = useState(0),
    a = g.activity;
  return (
    <>
      <Title
        over="EXPEDITION GATE"
        title="원정 관문"
        side={
          <span className="lv">
            <KeyRound size={14} />
            {g.keys}/9
          </span>
        }
      />
      <div className="segments">
        {["던전", "디딤돌", "리그"].map((v, i) => (
          <button
            key={v}
            className={category === i ? "active" : ""}
            onClick={() => set(i)}
          >
            {v}
          </button>
        ))}
      </div>
      {a && (
        <div className="card">
          <h3>{dungeon[a.mode] || "AI 결투"} 진행 중</h3>
          <p>
            {Math.ceil(30 - a.time)}초 · 누적 피해 {num(a.total)} · 처치{" "}
            {a.kills}
          </p>
          <progress value={a.time} max={30} />
        </div>
      )}
      {category === 0 && (
        <>
          <p className="hint">
            입장 시 열쇠 1개 사용 · 다음 충전{" "}
            {Math.ceil((600 - g.keyTime) / 60)}분
          </p>
          {dungeon.map((name, i) => (
            <article key={name} className={"banner banner" + i}>
              <small>원정 {i + 1} · 30초</small>
              <h2>{name}</h2>
              <p>
                {
                  [
                    "누적 피해에 비례해 골드를 회수합니다.",
                    "처치마다 8젬, 세 마리마다 스킬 소환권 1장.",
                    "수호자 Lv." + g.petStage + " 격파 시 알 1개와 강화석 3개.",
                  ][i]
                }
              </p>
              <button
                disabled={!!a || !g.dungeonKeys[i]}
                onClick={() => change((x) => activity(x, i))}
              >
                입장 · 열쇠 {g.dungeonKeys[i]}/3
              </button>
            </article>
          ))}
        </>
      )}
      {category === 1 && (
        <article className="card">
          <Footprints />
          <h2>별무리 디딤돌</h2>
          <p>
            세 발판 중 두 곳이 안전합니다. 안전한 발판을 고를 때마다 상금이
            1.55배가 됩니다.
          </p>
          {g.board ? (
            <>
              <h3>
                {g.board}번째 갈림길 · {g.pot} 젬
              </h3>
              <div className="pads">
                {[0, 1, 2].map((i) => (
                  <button key={i} onClick={() => change((x) => step(x, i))}>
                    ◇ {i + 1}
                  </button>
                ))}
              </div>
              <button
                className="primary"
                onClick={() => change((x) => step(x, 3))}
              >
                현재 보상 수령 후 종료
              </button>
            </>
          ) : (
            <button
              className="primary"
              disabled={!g.boardTickets && g.gems < 10}
              onClick={() => change((x) => step(x, -1))}
            >
              {g.boardTickets ? "무료 티켓 사용" : "10젬으로 입장"}
            </button>
          )}
        </article>
      )}
      {category === 2 && (
        <>
          <div className="card">
            <Trophy size={22} />
            <h2>{tiers[tier(g)]} 리그</h2>
            <p>{g.rating} RP · 상대는 현재 RP 구간 기준 고정 난이도 AI입니다.</p>
          </div>
          {opponentNames.map((n, i) => (
            <div className="rival" key={n}>
              <span>
                {n}
                <small>CP {num(rivalCP(g, i))}</small>
              </span>
              <button
                disabled={!!a}
                onClick={() => change((x) => activity(x, 3, i))}
              >
                결투
              </button>
            </div>
          ))}
        </>
      )}
    </>
  );
}
