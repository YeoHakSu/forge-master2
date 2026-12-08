import { growthDelta } from "../engine/eraRoute";
import { comparison, compareRows } from "../engine/gearCompare";
import { PITY } from "../engine/legacy";
import { useState, type CSSProperties } from "react";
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
import { cp, stats, upgradeCost, itemPerk, setBonus } from "../engine/world";
import { forge, improve, resolveLoot, sale, itemTitle } from "../engine/forge";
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
const flat = (key: keyof Stats) => key === "atk" || key === "hp" || key === "def";
const precise = (n: number) => Math.abs(n) > 0 && Math.abs(n) < .1 ? (n < 0 ? "−<0.1" : "<0.1") : Number(n.toFixed(1)).toLocaleString("ko-KR");
const unitValue = (k: keyof Stats, n: number, delta = false) =>
  flat(k) ? precise(n) : precise(n * 100) + (delta ? "pp" : "%");
function signed(n: number, format = precise) {
  return n === 0 ? "변화 없음" : (n < 0 ? "−" : "+") + format(Math.abs(n));
}
function StatComparison({rows, name}: {rows:ReturnType<typeof compareRows>; name:string}) {
  return rows.length ? <table className="gearCompareTable" aria-label={name}>
    <thead><tr><th scope="col">능력</th><th scope="col">현재</th><th scope="col">장착 후</th><th scope="col">차이</th></tr></thead>
    <tbody>{rows.map(({key, previous, next, delta})=><tr key={key}>
      <th scope="row">{statNames[key]}</th><td>{unitValue(key,previous)}</td><td>{unitValue(key,next)}</td>
      <td className={delta<0?"down":delta>0?"up":"neutral"}>{signed(delta,n=>unitValue(key,n,true))}</td>
    </tr>)}</tbody>
  </table> : <p>변동되는 능력치가 없습니다.</p>;
}
const perkLabel = (perk:ReturnType<typeof itemPerk>) => perk ? statNames[perk.key]+" +"+precise(perk.rate*100)+(flat(perk.key)?"%":"pp") : "없음";
function EquipCard({item,label,slot}:{item:Item|null;label:string;slot:number}) {
  const Icon=itemIcons[slot];
  return <div className="gearCompareCard" style={{"--gear-tint":item ? colors[item.grade] : "#97a3b1"} as CSSProperties}>
    <Icon size={20} aria-hidden="true"/><div><small>{label}</small>
    <strong>{item ? itemTitle(item) : "빈 "+slots[slot]+" 슬롯"}</strong>
    {item && <small>{grades[item.grade]} · Lv.{item.level} · {eras[item.era]}</small>}</div>
  </div>;
}
export function Loot() {
  const {game:g, change}=useGameEngine();
  const x=g.loot[0];
  const [selection,setSelection]=useState<Item|null>(null);
  if (!x) return null;
  const view = comparison(g,x);
  const {current,deltaCP}=view;
  const beforeAttack=stats(g).atk, afterAttack=stats(g,x).atk;
  const atkDelta=growthDelta(beforeAttack,afterAttack);
  const Icon=itemIcons[x.slot];
  const info = selection===x;
  const apply = (equip:boolean) => {setSelection(null); change(s=>resolveLoot(s,equip));};
  return <section className={"lootPanel "+(x.grade>=4?"rareLoot ":"")+(!current?"fillLoot":"")} style={{"--loot-color":colors[x.grade]} as CSSProperties} aria-label="단조 결과">
    <button className="lootSummary" aria-label="장비 상세 비교" aria-haspopup="dialog" onClick={()=>setSelection(x)}>
      <Icon size={24} style={{color:colors[x.grade]}} aria-hidden="true"/>
      <span><small style={{color:colors[x.grade]}}>{grades[x.grade]} · Lv.{x.level} · {slots[x.slot]}</small><b>{itemTitle(x)}</b></span>
      <em className={deltaCP<0?"down":deltaCP>0?"up":"neutral"}>전투력 {signed(deltaCP)}</em>
      <span aria-hidden="true">ⓘ</span>
    </button>
    {atkDelta !== null && atkDelta !== 0 && <p className="strikeGain"><b>장착하면 기본 공격</b><span>{num(beforeAttack)} → {num(afterAttack)} <em className={atkDelta < 0 ? "down" : "up"}>({atkDelta > 0 ? "+" : ""}{atkDelta}%)</em></span></p>}
    {g.loot.length>1 && <p className="gearWaiting">확인할 장비 {g.loot.length}개</p>}
    <div className="actions">
      <button onClick={()=>apply(false)}>판매 · {num(view.selling)} G</button>
      <button className="primary" onClick={()=>apply(true)}>{current ? "교체 장착" : "빈 슬롯 장착"}</button>
    </div>
    {info && <Dialog title="장비 상세 비교" close={()=>setSelection(null)}>
      <div className="gearCompareCards"><EquipCard item={current} label="현재 장비" slot={x.slot}/><EquipCard item={x} label="새 장비" slot={x.slot}/></div>
      <p className="gearCp">예상 전투력 <b>{num(view.beforeCP)} → {num(view.afterCP)}</b> <em className={deltaCP<0?"down":deltaCP>0?"up":"neutral"}>{signed(deltaCP)}</em></p>
      <h3>캐릭터 능력치 변화</h3>
      <StatComparison rows={view.total} name="캐릭터의 실제 능력치 비교"/>
      {(view.oldPerk || view.newPerk) && <p>장비 고유 효과: {perkLabel(view.oldPerk)} → {perkLabel(view.newPerk)}{g.cleared<4?" · 1-4 돌파 후 적용":""}</p>}
      {(view.oldSet!==0 || view.newSet!==0) && <p>시대 세트(공격·체력): +{Math.round(view.oldSet*100)}% → +{Math.round(view.newSet*100)}%</p>}
      <details className="gearRaw"><summary>장비 자체 옵션 보기</summary>
        <StatComparison rows={view.raw} name="장비 자체 옵션 비교"/>
        <small>pp는 두 퍼센트 수치의 차이입니다.</small>
      </details>
      <p>{current ? "교체하면 기존 장비가 "+num(view.replacing)+" G에 판매됩니다." : "빈 슬롯에 장착하므로 판매되는 장비가 없습니다."}</p>
      <div className="actions gearModalActions">
        <button onClick={()=>apply(false)}>판매 · {num(view.selling)} G</button>
        <button className="primary" onClick={()=>apply(true)}>{current?"교체 장착":"빈 슬롯 장착"}</button>
      </div>
    </Dialog>}
  </section>;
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
              title={it ? itemTitle(it) : label+" 비어 있음"}
              aria-label={label+" · "+(it ? grades[it.grade]+" Lv."+it.level : "비어 있음")}
              aria-haspopup="dialog"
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
      <div className="forgeHeadline">
        <h1>
          대장간 <small>Lv. {g.level}</small>
        </h1>
        <button onClick={() => setModal("대장간 정보")}>
          전투력 <b>{num(cp(s))}</b> ⓘ
        </button>
      </div>
      {g.legacy && <div className="pityLine" title="전설 이상 장비 획득 시 초기화"><span>{g.legacy.pity>=PITY-1 ? "다음 단조에서 전설 이상 확정" : "전설 이상 확정까지 "+(PITY-g.legacy.pity)+"회 이내"}</span><progress aria-label="전설 확정 진행도" max={PITY} value={g.legacy.pity}/></div>}
      <div className="forgeCore">
        <div className="workbench">
          <button
            className={"strike " + (!g.forged ? "firstStrike" : "")}
            aria-label="장비 단조"
            disabled={!g.hammers || !!g.loot.length}
            onClick={() => change((x) => forge(x))}
          >
            <div className="halo" />
            {g.serial > 0 && !g.auto && !g.lowPower && <span key={"impact-" + g.serial} className="metalImpact" aria-hidden="true"><i/><i/><i/><i/></span>}
            <div key={g.serial} className={g.serial ? "struck" : ""}>
              <AnvilArt era={g.era} />
            </div>
            <strong>
              <Hammer size={14} /> 망치질
            </strong>
            <small>{g.loot.length ? "새 장비 처리 후 단조" : !g.hammers ? "사용할 망치가 없습니다" : !g.forged ? "망치 1개로 첫 장비 만들기" : "망치 1개 소모 · " + g.hammers + "개 보유"}</small>
          </button>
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
          {g.resumePending && <small className="forgeAutoState">장비 처리 대기 중</small>}
        </div>
        <button
          className="upgrade"
          disabled={g.level >= 500 || (g.forgeEnd ? g.gems < 25 : g.gold < upgradeCost(g))}
          onClick={() => change((x) => improve(x, Date.now()))}
        >
          <Anvil size={20} />
          <span>
            {g.level >= 500 ? "최대 레벨" : g.forgeEnd
              ? "증축 중 · " +
                Math.max(0, Math.ceil((g.forgeEnd - Date.now()) / 1000)) +
                "초"
              : "대장간 업그레이드"}
            <small>
              {g.level >= 500 ? "증축 완료" : g.forgeEnd
                ? "즉시 완료 · 25 젬"
                : "Lv. " + g.level + " → " + (g.level + 1)}
            </small>
          </span>
          {!g.forgeEnd && g.level < 500 && (
            <b>
              <Coins size={13} />
              {num(upgradeCost(g))}
            </b>
          )}
          <ChevronUp size={16} />
        </button>
      </div>
      {modal && (
        <Dialog title={modal} close={() => setModal("")}>
          {modal === "대장간 정보" ? (
            <>
              <div className="statRow">
                <b>공격 {num(s.atk)}</b>
                <b>체력 {num(s.hp)}</b>
                <b>방어 {num(s.def)}</b>
              </div>
              <p>
                숙련 Lv.{1 + Math.floor(Math.sqrt(g.xp / 40))} · EXP {num(g.xp)}
              </p>
              <p>전투력은 장비 비교용 추정치이며, 승리를 보장하지 않습니다.</p>
              <p>시대 세트 보너스: 공격·체력 +{Math.round(setBonus(g)*100)}%</p>
              <div className="statRow"><span>공격 속도</span><b>+{Math.round(s.speed*100)}%</b></div>
              <div className="statRow"><span>치명 확률 / 피해</span><b>{Math.round(s.crit*100)}% / +{Math.round(s.critDmg*100)}%</b></div>
              <div className="statRow"><span>흡혈 / 회피 / 스킬 피해</span><b>{Math.round(s.drain*100)}% / {Math.round(s.dodge*100)}% / +{Math.round(s.skill*100)}%</b></div>
              <h3>장착 장비</h3>
              <div className="gearList">
                {rack(0)}
                {rack(4)}
              </div>
              <div className="actions">
                <button onClick={() => setModal("필터 설정")}>
                  자동 단조 필터
                </button>
                <button
                  onClick={() => {
                    setLv(g.level);
                    setModal("등급 확률");
                  }}
                >
                  등급 확률
                </button>
              </div>
            </>
          ) : modal === "필터 설정" ? (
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
                  ["autoEquip", "보조 옵션 손실 없는 상위 일반 장비 자동 장착"],
                  ["autoResume", "장비 처리 후 자동 단조 재개"],
                  ["protectOption", "보조 옵션 상승 장비 자동 판매 보호"],
                ] as const
              ).map(([key, label]) => (
                <p key={key}>
                  <label>
                    <input
                      type="checkbox"
                      checked={key === "autoEquip" ? !!g.autoEquip : g[key] !== false}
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
              <p>현재 시대 첫 장비와 보호 등급 이상은 확인을 기다립니다. 보호 등급 미만은 위 설정에 따라 자동 장착·판매될 수 있습니다.</p>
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
              <small>기본 등급 확률입니다. 첫 7번째 단조(영웅 이상)와 누적 전설 보장은 별도입니다.</small>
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
              <p>{eras[equipped.era]} 시대 · Lv.{equipped.level}</p>
              <dl className="gearEquippedStats">{compareRows(zero(),equipped.stats,false).map(({key,next})=><div key={key}><dt>{statNames[key]}</dt><dd>{unitValue(key,next)}</dd></div>)}</dl>
              {itemPerk(equipped) && <p className="perkText">고유 효과 · {statNames[itemPerk(equipped)!.key]} +{itemPerk(equipped)!.rate * 100}%</p>}
            </>
          ) : (
            <p>비어 있는 슬롯입니다. 단조로 이 부위의 장비를 획득하세요.</p>
          )}
        </Dialog>
      )}
    </>
  );
}
