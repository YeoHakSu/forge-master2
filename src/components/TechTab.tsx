import { Network } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { effects, prereq, research } from "../data/gameData";
import { tech } from "../engine/growth";
import { Title } from "./Controls";
export default function TechTab() {
  const { game: g, change } = useGameEngine();
  return (
    <>
      <Title
        over="RESEARCH ARCHIVE"
        title="기술 연구"
        side={<span className="lv">연구점 {g.points}</span>}
      />
      <div className="techTree">
        {research.map((r, i) => {
          const n = g.research[i],
            p = prereq[i],
            locked = p >= 0 && !g.research[p];
          return (
            <article key={r} className="card">
              <Network size={17} />
              <small>{p < 0 ? "기초 연구" : "↳ " + research[p]}</small>
              <h3>{r}</h3>
              <p>{effects[i]}</p>
              <button
                disabled={
                  locked || n >= 10 || g.points < n + 1 || g.gold < 25 * (n + 1)
                }
                onClick={() => change((x) => tech(x, i), "level")}
              >
                {locked
                  ? "선행 연구 필요"
                  : n >= 10
                    ? "연구 완료"
                    : "Lv." +
                      n +
                      " ↑ · " +
                      (n + 1) +
                      "점 / " +
                      25 * (n + 1) +
                      " G"}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}
