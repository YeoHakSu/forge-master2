import { useState } from "react";
import { Dialog } from "./Controls";
import { Flag, Hammer, ChevronRight, CalendarDays } from "lucide-react";
import { eras, eraGate, forgeGate } from "../data/gameData";
import { stageName } from "../utils/format";
import { eraPerks } from "../engine/world";
import { useGameEngine } from "../hooks/useGameEngine";
export function EraPath({ forge }: { forge: () => void }) {
  const { game: g } = useGameEngine(),
    i = g.era + 1,
    [open, setOpen] = useState(false);
  if (i >= eras.length)
    return <div className="eraPath">최종 시대 · {eras[g.era]}</div>;
  return (
    <div className="eraPath">
      <button onClick={() => setOpen(true)} aria-label="시대 진화 조건">
        <strong>
          {eras[g.era]} <ChevronRight size={12} /> {eras[i]}
        </strong>{" "}
        <small>{Math.min(g.cleared,eraGate[i])}/{eraGate[i]} 구역 · Lv.{Math.min(g.level,forgeGate[i])}/{forgeGate[i]}</small> ⓘ
      </button>
      {open && (
        <Dialog title="시대 진화 조건" close={() => setOpen(false)}>
          <h3>
            {eras[g.era]} → {eras[i]}
          </h3>
          <p>새 시대 효과 · {eraPerks[i]}</p>
          <div className="legacyProgress"><progress value={Math.min(g.cleared,eraGate[i])} max={eraGate[i]}/><small>구역 {Math.max(0,eraGate[i]-g.cleared)}개 남음</small><progress value={Math.min(g.level,forgeGate[i])} max={forgeGate[i]}/><small>대장간 {Math.max(0,forgeGate[i]-g.level)}레벨 남음</small></div>
          <p>
            {" "}
            <Flag size={12} />
            {g.cleared >= eraGate[i]
              ? "✓"
              : stageName(Math.max(1, g.cleared))}{" "}
            / {stageName(eraGate[i])}
          </p>
          <button
            onClick={() => {
              setOpen(false);
              forge();
            }}
          >
            <Hammer size={12} />
            Lv.{g.level} / {forgeGate[i]}
          </button>
        </Dialog>
      )}
    </div>
  );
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
