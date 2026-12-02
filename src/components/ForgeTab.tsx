import { useState } from "react";
import {
  Anvil,
  Hammer,
  SlidersHorizontal,
  ChartNoAxesColumnIncreasing,
  Coins,
  ChevronUp,
  Zap,
} from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { cp, stats, upgradeCost } from "../engine/world";
import { forge, improve, resolveLoot, sale } from "../engine/forge";
import {
  colors,
  grades,
  materials,
  odds,
  slots,
  statNames,
  palette,
  zero,
  eraGate,
  forgeGate,
  eras,
} from "../data/gameData";
import { num } from "../utils/format";
import type { Item, Stats } from "../types/game";
import { Dialog, itemIcons, Title } from "./Controls";
function AnvilArt({ era }: { era: number }) {
  const cool = era >= 6;
  return (
    <svg viewBox="0 0 190 145" aria-hidden="true" className="anvilArt">
      <defs>
        <radialGradient id="ember">
          <stop stopColor={cool ? "#4cd3de" : "#ff973f"} stopOpacity=".86" />
          <stop offset="1" stopColor="#d87f32" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="metal" x2=".2" y2="1">
          <stop stopColor="#d1c9bb" />
          <stop offset=".35" stopColor={palette[era]} />
          <stop offset="1" stopColor="#363542" />
        </linearGradient>
      </defs>
      <g opacity=".42" fill="none" stroke="#987854" strokeWidth=".8">
        <path d="M6 111l31 11 18-6m84 6 39-13m-26 17 24-7M25 126l19 6m31-105 5-6m-36 17 4-7m103 6 3-6" />
        <ellipse cx="95" cy="114" rx="81" ry="19" strokeDasharray="9 6 2 6" />
      </g>
      <ellipse cx="93" cy="108" rx="89" ry="30" fill="url(#ember)" />
      <path d="M44 115l45-17 54 13-39 20z" fill="#25242a" stroke="#a67548" />
      <path d="M54 106l28-10 37 2 13 9-37 11z" fill="url(#metal)" />
      <path
        d="M75 72l42-4-9 17 9 15-27 7-19-7 13-18z"
        fill="url(#metal)"
        stroke="#44414b"
      />
      <path
        d={
          era < 1
            ? "M21 57l33-7 16-8 75 1 14 12-18 20-65 9-31-13z"
            : "M12 55l39 2 17-15 89-2 6 9-21 23-66 12-29-13z"
        }
        fill="url(#metal)"
        stroke="#3a3941"
        strokeWidth="2"
      />
      <path
        d="M12 55l40 1 17-15 88-2 6 9-81 12-27 4z"
        fill={cool ? "#a2dede" : "#d6c9b6"}
      />
      <path d="M76 61l82-12-9 9-69 12z" fill="#484755" />
      <path d="M69 43l86-3-69 9z" fill="#fff1d7" />
      <path d="M64 73l14 7 47-7-30 8-19 2z" fill="#ffd6a2" opacity=".7" />
      <path
        d="M77 102l10 3 19-4M80 97l9 3 17-4"
        fill="none"
        stroke="#d9b48d"
        strokeWidth="1.5"
      />
      {era >= 1 && <path d="M88 67l6-4 6 2-7 6z" fill="#e4be88" />}
      {era >= 2 && <path d="M105 62l28-4-6 3-22 4z" fill="#c8ced6" />}
      {era >= 4 && (
        <g fill="#b99b7b">
          <circle cx="125" cy="60" r="2" />
          <circle cx="132" cy="59" r="2" />
          <path d="M77 87h6v9h-6zm32-3h6v11h-6z" />
        </g>
      )}
      {era >= 6 && (
        <g stroke="#7bfff2" fill="none">
          <path d="M73 60l63-9M83 94l8 2 15-4" />
        </g>
      )}
      <g className="hammerHead">
        <path
          d="M110 45l33-32 5 6-32 34z"
          fill="#aa7956"
          stroke="#3e3538"
          strokeWidth="2"
        />
        <path
          d="M125 11l10-9 22 15-9 12z"
          fill="#95a0ab"
          stroke="#353640"
          strokeWidth="2"
        />
        <path d="M126 10l10-7 20 14-8 4z" fill="#d8d6cc" />
      </g>
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx={57 + i * 9}
          cy={48 - ((i * 7) % 26)}
          r={1 + (i % 2)}
          fill="#ffc880"
          className="spark"
          style={{ animationDelay: i * 0.055 + "s" }}
        />
      ))}
    </svg>
  );
}
function details(item: Item, other?: Item | null) {
  return (Object.keys(statNames) as (keyof Stats)[])
    .filter((k) => item.stats[k] || other?.stats[k])
    .map((k) => {
      const base = ["atk", "hp", "def"].includes(k),
        v = item.stats[k],
        d = v - (other?.stats[k] || 0),
        fmt = (x: number) => (base ? num(x) : +(x * 100).toFixed(1) + "%");
      return (
        <div key={k} className="statRow">
          <span>{statNames[k]}</span>
          <b>{fmt(v)}</b>
          <em className={d < 0 ? "down" : "up"}>
            {d === 0 ? "—" : (d > 0 ? "▲ " : "▼ ") + fmt(Math.abs(d))}
          </em>
        </div>
      );
    });
}
export function Loot() {
  const { game: g, change } = useGameEngine(),
    x = g.loot[0];
  if (!x) return null;
  const Icon = itemIcons[x.slot],
    d = cp(stats(g, x)) - cp(stats(g));
  return (
    <section className="lootPanel" aria-label="단조 결과">
      <div
        className={"lootHero rarity" + x.grade}
        style={{ color: colors[x.grade] }}
      >
        <Icon size={45} />
        <small>
          {grades[x.grade]} · Lv.{x.level}
        </small>
        <h2>
          {materials[x.era]} {slots[x.slot]}
        </h2>
      </div>
      <div className="statRow">
        <b>전투력 변화</b>
        <em className={d < 0 ? "down" : "up"}>
          {d >= 0 ? "▲" : "▼"} {num(Math.abs(d))} ({d >= 0 ? "+" : ""}
          {((d * 100) / Math.max(1, cp(stats(g)))).toFixed(1)}%)
        </em>
      </div>
      <p className="compareBasics">
        공격 {num(x.stats.atk)} · 체력 {num(x.stats.hp)} · 방어{" "}
        {num(x.stats.def)}
      </p>
      <small>
        {(Object.keys(x.stats) as (keyof Stats)[])
          .filter(
            (k) =>
              !["hp", "atk", "def"].includes(k) &&
              x.stats[k] &&
              !g.gear[x.slot]?.stats[k],
          )
          .map((k) => "새 옵션 · " + statNames[k])
          .join(" / ")}
      </small>
      <details key={g.serial + "-" + g.loot.length}>
        <summary>세부 수치 비교</summary>
        {details(x, g.gear[x.slot])}
      </details>
      <div className="actions">
        <button onClick={() => change((s) => resolveLoot(s, false))}>
          판매 · {num(sale(x))} G
        </button>
        <button
          className="primary"
          onClick={() => change((s) => resolveLoot(s, true))}
        >
          장착하기
        </button>
      </div>
      <small>교체한 장비는 자동 판매됩니다.</small>
    </section>
  );
}
export default function ForgeTab() {
  const { game: g, change } = useGameEngine(),
    [modal, setModal] = useState(""),
    [slot, setSlot] = useState(-1),
    [lv, setLv] = useState(g.level),
    s = stats(g);
  function rack(start: number) {
    return (
      <div className="rack">
        {slots.slice(start, start + 4).map((label, j) => {
          const i = start + j,
            it = g.gear[i],
            Icon = itemIcons[i];
          return (
            <button
              key={label}
              title={label}
              aria-label={label}
              onClick={() => setSlot(i)}
              style={{ color: it ? colors[it.grade] : undefined }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {it && <i />}
            </button>
          );
        })}
      </div>
    );
  }
  const equipped = g.gear[slot];
  return (
    <>
      <Title
        over="THE FOUNDRY"
        title="시대의 대장간"
        side={<span className="lv">Lv. {g.level}</span>}
      />
      <div className="power">
        <Zap size={20} />
        <div>
          <small>전투력</small>
          <strong>{num(cp(s))}</strong>
        </div>
        <dl>
          {[
            ["공격", s.atk],
            ["체력", s.hp],
            ["방어", s.def],
          ].map(([k, n]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{num(Number(n))}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="workbench">
        {rack(0)}
        <button
          className={"strike " + (!g.forged ? "firstStrike" : "")}
          aria-label="장비 단조"
          disabled={!g.hammers || !!g.loot.length}
          onClick={() => change((x) => forge(x))}
        >
          <div className="halo" />
          <div key={g.serial} className={g.serial ? "struck" : ""}>
            <AnvilArt era={g.era} />
          </div>
          <strong>
            <Hammer size={14} /> 망치질
          </strong>
          <small>망치 1개 소모</small>
        </button>
        {rack(4)}
      </div>
      <div className="tools">
        <label>
          <input
            type="checkbox"
            checked={g.auto || !!g.resumePending}
            onChange={(e) =>
              change((x) => {
                x.resumePending = false;
                x.auto = e.target.checked;
              })
            }
          />{" "}
          자동 단조
        </label>
        <button onClick={() => setModal("필터 설정")}>
          <SlidersHorizontal size={14} /> 필터
        </button>
        <button
          onClick={() => {
            setLv(g.level);
            setModal("등급 확률");
          }}
        >
          <ChartNoAxesColumnIncreasing size={14} /> 확률
        </button>
      </div>
      <button
        className="upgrade"
        disabled={g.forgeEnd ? g.gems < 25 : g.gold < upgradeCost(g)}
        onClick={() => change((x) => improve(x, Date.now()))}
      >
        <Anvil size={20} />
        <span>
          {g.forgeEnd
            ? "증축 중 · " +
              Math.max(0, Math.ceil((g.forgeEnd - Date.now()) / 1000)) +
              "초"
            : "대장간 업그레이드"}
          <small>
            {g.forgeEnd
              ? "즉시 완료 · 25 젬"
              : "Lv. " + g.level + " → " + (g.level + 1)}
          </small>
        </span>
        {!g.forgeEnd && (
          <b>
            <Coins size={13} />
            {num(upgradeCost(g))}
          </b>
        )}
        <ChevronUp size={16} />
      </button>
      <p className="hint">
        숙련 Lv.{1 + Math.floor(Math.sqrt(g.xp / 40))} · EXP {num(g.xp)}
        {g.era < 7 &&
          " · 다음 시대 " +
            eras[g.era + 1] +
            " : " +
            eraGate[g.era + 1] +
            "스테이지 돌파 / Lv." +
            forgeGate[g.era + 1]}
      </p>
      {modal && (
        <Dialog title={modal} close={() => setModal("")}>
          {modal === "필터 설정" ? (
            <>
              <label>
                보호할 최소 등급{" "}
                <select
                  value={g.filter}
                  onChange={(e) =>
                    change((x) => {
                      x.filter = +e.target.value;
                    })
                  }
                >
                  {grades.map((n, i) => (
                    <option key={n} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                <label>
                  <input
                    type="checkbox"
                    checked={g.filterDrop}
                    onChange={(e) =>
                      change((x) => {
                        x.filterDrop = e.target.checked;
                      })
                    }
                  />{" "}
                  전투력 하락만 판매 (해제 시 동점 포함)
                </label>
              </p>
              {(
                [
                  ["fillEmpty", "빈 슬롯 자동 장착"],
                  ["autoResume", "장비 처리 후 자동 단조 재개"],
                  ["protectOption", "새 보조 옵션 자동 판매 보호"],
                ] as const
              ).map(([key, label]) => (
                <p key={key}>
                  <label>
                    <input
                      type="checkbox"
                      checked={g[key] !== false}
                      onChange={(e) =>
                        change((x) => {
                          x[key] = e.target.checked;
                        })
                      }
                    />{" "}
                    {label}
                  </label>
                </p>
              ))}
              <p>보호 등급 이상이거나 전투력이 오르면 자동 단조가 멈춥니다.</p>
            </>
          ) : (
            <>
              <label>
                대장간 레벨{" "}
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={lv}
                  onChange={(e) =>
                    setLv(Math.max(1, Math.min(500, +e.target.value)))
                  }
                />
              </label>
              {odds(lv).map((p, i) => (
                <div className="statRow" key={i}>
                  <span style={{ color: colors[i] }}>{grades[i]}</span>
                  <b>{+(p * 100).toFixed(6)}%</b>
                </div>
              ))}
              <small>첫 7번째 단조는 영웅 이상 보장입니다.</small>
            </>
          )}
        </Dialog>
      )}
      {slot >= 0 && (
        <Dialog title={slots[slot]} close={() => setSlot(-1)}>
          {equipped ? (
            <>
              <h3>
                {materials[equipped.era]} {slots[slot]} ·{" "}
                {grades[equipped.grade]}
              </h3>
              {details(equipped, { ...equipped, stats: zero() })}
            </>
          ) : (
            <p>비어 있는 슬롯입니다. 단조로 이 부위의 장비를 획득하세요.</p>
          )}
        </Dialog>
      )}
    </>
  );
}
