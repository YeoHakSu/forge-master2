import { Flag, Hammer, ChevronRight, CalendarDays } from "lucide-react";
import { eras, eraGate, forgeGate } from "../data/gameData";
import { stageName } from "../utils/format";
import { useGameEngine } from "../hooks/useGameEngine";
export function EraPath({ forge }: { forge: () => void }) {
  const { game: g } = useGameEngine(),
    i = g.era + 1;
  if (i >= eras.length)
    return <div className="eraPath">최종 시대 · {eras[g.era]}</div>;
  return (
    <div className="eraPath">
      <strong>
        {eras[g.era]} <ChevronRight size={12} /> {eras[i]}
      </strong>
      <button
        title="전투 진행 보기"
        onClick={() =>
          document.querySelector(".scene")?.scrollIntoView({ block: "nearest" })
        }
      >
        <Flag size={12} />
        {g.cleared >= eraGate[i]
          ? "✓"
          : stageName(Math.max(1, g.cleared))} / {stageName(eraGate[i])}
      </button>
      <button onClick={forge}>
        <Hammer size={12} />
        Lv.{g.level} / {forgeGate[i]}
      </button>
    </div>
  );
}
export function FieldDesk() {
  const { game: g } = useGameEngine();
  return (
    <div className="fieldDesk">
      <small>FIELD JOURNAL</small>
      <h2>원정 수첩</h2>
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
    </div>
  );
}
