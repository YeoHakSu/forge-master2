import { Gem, Boxes, Ticket, Hammer } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { groups, drawLevel, cap, catalog } from "../data/gameData";
import { summon, equipUnit } from "../engine/growth";
import { hammerCap } from "../engine/world";
import { groupName } from "./CompanionTab";
import { Title } from "./Controls";
export default function SummonTab() {
  const { game: g, change } = useGameEngine();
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
      {groups.map((k, i) => (
        <article className={"banner banner" + i} key={k}>
          <div className="sigil">{["✧", "◈", "♞"][i]}</div>
          <small>
            소환 Lv.{drawLevel(g.pulls[k])} · 누적 {g.pulls[k]}회
          </small>
          <h2>{groupName[k]} 소환</h2>
          <div className="actions">
            {([1, 10] as const).map((n) => {
              const ticket = k === "skills" && g.skillTickets >= n,
                price = n === 1 ? 50 : 450;
              return (
                <button
                  key={n}
                  disabled={!ticket && g.gems < price}
                  onClick={() => change((x) => summon(x, k, n), "rare")}
                >
                  {n}회 · {ticket ? <Ticket size={13} /> : <Gem size={13} />}{" "}
                  {ticket ? n : price}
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
                빈 슬롯에 바로 편성
              </button>
            )}
        </article>
      ))}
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
