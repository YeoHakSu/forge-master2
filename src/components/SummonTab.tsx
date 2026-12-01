import { Gem, Boxes, Ticket, Hammer } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { groups, drawLevel } from "../data/gameData";
import { summon } from "../engine/growth";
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
