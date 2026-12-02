import { useState } from "react";
import { Egg } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { cap, catalog, colors, groups, rarityOf, skillScale, skillCooldown } from "../data/gameData";
import { equipUnit, strengthen } from "../engine/growth";
import { Dialog, Title } from "./Controls";
import type { Group } from "../types/game";
export const groupName = { skills: "스킬", pets: "펫", mounts: "탈것" };
export default function CompanionTab() {
  const { game: g, change } = useGameEngine(),
    [k, setK] = useState<Group>("skills"),
    [selected, setSelected] = useState(-1),
    unit = g[k][selected];
  return (
    <>
      <Title
        over="FIELD COMPANIONS"
        title="원정대"
        side={
          <span className="lv">
            {g.loadout[k].length} / {cap[k]} 편성
          </span>
        }
      />
      <div className="segments">
        {groups.map((v) => (
          <button
            className={k === v ? "active" : ""}
            onClick={() => {
              setK(v);
              setSelected(-1);
            }}
            key={v}
          >
            {groupName[v]}
          </button>
        ))}
      </div>
      <p className="hint">
        {k === "skills"
          ? "보유 레벨당 공격·체력 +1.2%. 편성한 스킬은 자동 시전됩니다."
          : k === "pets"
            ? "동일 등급 펫 2종을 모으면 영구 공격 +2.5%, 체력 +3.5%, 60젬을 받습니다."
            : "탑승하면 외형이 바뀌고 공격력과 체력이 함께 증가합니다."}
      </p>
      <div className="collection">
        {catalog[k].map((u, i) => (
          <button
            key={u.name}
            className={
              (g[k][i].level ? "known " : "") +
              (g.loadout[k].includes(i) ? "selected" : "")
            }
            onClick={() => setSelected(i)}
          >
            <i style={{ color: colors[rarityOf(i) + 1] }}>{u.icon}</i>
            <b>{u.name}</b>
            <small>
              {g.loadout[k].includes(i) ? "편성 · " : ""}
              {g[k][i].level ? "Lv." + g[k][i].level : "미발견"}
            </small>
          </button>
        ))}
      </div>
      {k === "pets" && (
        <>
          <button
            className="wide"
            disabled={!!g.hatch || !g.eggs}
            onClick={() =>
              change((x) => {
                if (!x.hatch && x.eggs) {
                  x.eggs--;
                  x.hatch = Date.now() + 60000;
                }
              })
            }
          >
            <Egg size={16} />
            {g.hatch
              ? "부화 중 · " +
                Math.max(0, Math.ceil((g.hatch - Date.now()) / 1000)) +
                "초"
              : "알 부화 · 보유 " + g.eggs + "개"}
          </button>
          <small>완성된 도감 {g.discoveries.length} / 3</small>
        </>
      )}
      {selected >= 0 && (
        <Dialog title={catalog[k][selected].name} close={() => setSelected(-1)}>
          <div className="unitSymbol">{catalog[k][selected].icon}</div>
          <p>{catalog[k][selected].effect}</p>
          {k === "skills" && <p>공격력의 {Math.round(skillScale[selected] * (1 + .15 * Math.max(0,unit.level-1))*100)}% 피해 · {skillCooldown[selected]}초마다 시전<br/>다음 레벨: {Math.round(skillScale[selected] * (1 + .15 * unit.level)*100)}%</p>}
          {k === "pets" && <p>2초마다 공격력의 {Math.round(12 * unit.level * (1 + .12*g.research[9]))}% 피해<br/>다음 레벨: {Math.round(12 * (unit.level+1) * (1+.12*g.research[9]))}%</p>}
          <p>
            Lv.{unit.level} ·{" "}
            {k === "mounts" ? "강화석 " + g.stones : "조각 " + unit.shards} /{" "}
            {unit.level || 1}
          </p>
          <div className="actions">
            <button
              disabled={
                !unit.level ||
                (k === "mounts" ? g.stones : unit.shards) < unit.level
              }
              onClick={() => change((x) => strengthen(x, k, selected), "level")}
            >
              강화
            </button>
            <button
              className="primary"
              disabled={!unit.level}
              onClick={() => change((x) => equipUnit(x, k, selected))}
            >
              {g.loadout[k].includes(selected)
                ? "편성 해제"
                : k === "mounts"
                  ? "탑승"
                  : "편성하기"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
