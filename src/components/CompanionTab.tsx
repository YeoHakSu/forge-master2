import { useState } from "react";
import { Egg, Plus } from "lucide-react";
import { useGameEngine } from "../hooks/useGameEngine";
import { cap, catalog, colors, groups, rarityOf, skillScale, skillCooldown } from "../data/gameData";
import { strengthen } from "../engine/growth";
import { applyFormation, strengthenQuote } from "../engine/companions";
import { stats } from "../engine/world";
import { Dialog, Title } from "./Controls";
import type { Group } from "../types/game";
export const groupName = { skills: "스킬", pets: "펫", mounts: "탈것" };
const petEffect = ["공격력", "최대 체력", "치명타 확률", "공격 속도", "흡혈", "스킬 피해"];
const petRates = [4, 6, 2.5, 3.5, 2, 7];
const fmt = (n: number) => Number(n.toFixed(1)).toLocaleString("ko-KR");

export default function CompanionTab({ initialGroup = "skills" }: { initialGroup?: Group }) {
  const { game: g, change } = useGameEngine();
  const [k, setK] = useState<Group>(initialGroup);
  const [selected, setSelected] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "owned" | "equipped">("all");
  const [replace, setReplace] = useState<number | undefined>();
  const [notice, setNotice] = useState("");
  const list = g.loadout[k], units = catalog[k];
  const rows = units.map((u, i) => ({ u, i })).filter(({ i }) =>
    filter === "all" || (filter === "owned" ? g[k][i].level > 0 : list.includes(i))
  );
  const owned = g[k].filter((u) => u.level > 0).length;
  const show = (i: number | null) => { setSelected(i); setReplace(undefined); setNotice(""); };
  const slotVerb = k === "mounts" ? "탑승" : "편성";
  const unit = selected === null ? undefined : g[k][selected];
  const worn = selected !== null && list.includes(selected);
  const full = list.length >= cap[k];
  const quote = selected === null ? undefined : strengthenQuote(g, k, selected);
  const current = stats(g);
  const canPreview = selected !== null && unit?.level && (worn || !full || replace !== undefined);
  const preview = canPreview ? { ...g, loadout: { ...g.loadout, [k]: [...list] }} : undefined;
  if (preview && selected !== null) applyFormation(preview, k, selected, worn ? undefined : replace);
  const next = preview ? stats(preview) : undefined;
  const deltaKeys = (["atk", "hp", "crit", "speed", "drain", "skill"] as const);
  const deltaLabels = ["공격력", "최대 체력", "치명타 확률", "공격 속도", "흡혈", "스킬 피해"];
  const deltaRows = next ? deltaKeys.flatMap((key, i) => {
    const multiplier = i >= 2 ? 100 : 1;
    return Math.abs(next[key] - current[key]) > 0.000001
      ? [{ label: deltaLabels[i], before: fmt(current[key] * multiplier), after: fmt(next[key] * multiplier), suffix: i >= 2 ? "%" : "" }]
      : [];
  }) : [];

  return <>
    <Title over="FIELD COMPANIONS" title="원정대" side={<span className="lv">{slotVerb} {list.length}/{cap[k]}</span>} />
    <div className="segments" role="group" aria-label="원정대 유형">
      {groups.map((v) => <button key={v} aria-pressed={k === v} className={k === v ? "active" : ""}
        onClick={() => { setK(v); setFilter("all"); show(null); }}>{groupName[v]}</button>)}
    </div>
    <section className="crewFormation" aria-label={slotVerb + " 현황"}>
      <b>{slotVerb} 현황</b>
      <div className="crewSlotBar">
        {Array.from({ length: cap[k] }, (_, pos) => {
          const i = list[pos], u = units[i];
          return u ? <button key={pos} onClick={() => show(i)} aria-label={u.name + " " + slotVerb + " 상세"}>
            <span aria-hidden="true">{u.icon}</span><small>{u.name}</small>
          </button> : <button key={pos} onClick={() => setFilter("owned")} aria-label={"빈 자리 " + (pos + 1) + " · 보유 목록 보기"}>
            <Plus size={16} aria-hidden="true" /><small>빈 자리</small>
          </button>;
        })}
      </div>
    </section>
    <p className="hint">{k === "skills" ? "모든 보유 스킬은 레벨당 공격·체력 보너스에 기여합니다. 편성한 스킬만 자동 시전됩니다."
      : k === "pets" ? "편성한 펫은 2초마다 공격합니다. 완성한 도감 보너스는 편성과 관계없이 유지됩니다."
      : "탈것은 하나만 탑승할 수 있습니다. 탑승한 탈것만 공격·체력과 외형에 반영됩니다."}</p>
    <div className="crewFilter" role="group" aria-label="목록 필터">
      {(["all", "owned", "equipped"] as const).map((v, i) => <button key={v} aria-pressed={filter === v} onClick={() => setFilter(v)}>
        {["전체 " + units.length, "보유 " + owned, slotVerb + " " + list.length][i]}
      </button>)}
    </div>
    {rows.length === 0 && <p className="crewEmpty">{filter === "owned"
      ? (k === "pets" ? "보유한 펫이 없습니다. 소환하거나 아래에서 알을 부화시키십시오." : "보유한 유닛이 없습니다. 소환/상점에서 얻을 수 있습니다.")
      : slotVerb + "한 유닛이 없습니다. 보유 탭에서 골라 보십시오."}</p>}
    <div className="collection crewCollection">
      {rows.map(({ u, i }) => <button key={u.name} aria-haspopup="dialog" className={
        (g[k][i].level ? "known " : "") + (list.includes(i) ? "selected" : "")} onClick={() => show(i)}>
        <i aria-hidden="true" style={{ color: colors[rarityOf(i) + 1] }}>{u.icon}</i>
        <b>{u.name}</b>
        <small>{list.includes(i) ? slotVerb + " 중 · " : ""}{g[k][i].level ? "Lv." + g[k][i].level : "미발견"}</small>
      </button>)}
    </div>
    {k === "pets" && <section id="crew-hatchery" tabIndex={-1} aria-label="펫 부화" className="crewFormation">
      <div className="crewHead"><b>펫 도감</b><span>{g.discoveries.length}/3 완성</span></div>
      <p className="hint">짝 완성마다 영구 공격 +2.5% · 체력 +3.5% · 60젬</p>
      <ul className="crewPairs">{Array.from({ length: 3 }, (_, i) => <li key={i}>
        <span>{units[i * 2].name} + {units[i * 2 + 1].name}</span>
        <b>{g.discoveries.includes(i) ? "완성" : g.pets.slice(i * 2, i * 2 + 2).filter((x) => x.level > 0).length + "/2"}</b>
      </li>)}</ul>
      <button className="wide" disabled={!!g.hatch || !g.eggs} onClick={() => change((x) => {
        if (!x.hatch && x.eggs) { x.eggs--; x.hatch = Date.now() + 60000; }
      })}><Egg size={16} />{g.hatch ? "부화 중 · " + Math.max(0, Math.ceil((g.hatch - Date.now()) / 1000)) + "초"
          : g.eggs ? "알 부화 (60초) · 보유 " + g.eggs + "개" : "부화할 알 없음"}</button>
      {g.hatch > 0 && <small>다른 메뉴로 이동해도 부화가 계속됩니다.</small>}
    </section>}
    {selected !== null && unit && quote && <Dialog title={units[selected].name} close={() => show(null)}>
      <div className="unitSymbol" aria-hidden="true">{units[selected].icon}</div>
      <p className="crewState">{unit.level ? "Lv." + unit.level + (worn ? " · " + slotVerb + " 중" : " · 대기 중") : "미발견"}</p>
      {!unit.level ? <p>소환/상점{ k === "pets" ? " 또는 알 부화" : ""}에서 획득하면 강화 및 {slotVerb}할 수 있습니다.</p> :
      <div className="crewDetails">
        <p>{units[selected].effect}</p>
        {k === "skills" && <p>{skillCooldown[selected]}초마다 자동 시전 · 공격력 대비 기본 배율 <b>{fmt(100 * skillScale[selected] * (1 + .15 * (unit.level - 1)))}% → {fmt(100 * skillScale[selected] * (1 + .15 * unit.level))}%</b><br/><small>편성 시 시전하며 스킬 피해 보너스는 별도 적용됩니다.</small></p>}
        {k === "pets" && <><p>{petEffect[selected]} +{fmt(petRates[selected] * unit.level)}{selected >= 2 ? "%p" : "%"} · 편성 시</p>
          <p>2초마다 공격력 대비 <b>{fmt(12 * unit.level * (1 + .12 * g.research[9]))}% → {fmt(12 * (unit.level + 1) * (1 + .12 * g.research[9]))}%</b> 피해</p></>}
        {k === "mounts" && <p>탑승 시 공격·체력 합산 보너스 <b>+{fmt(18 + 6 * (selected + unit.level))}% → +{fmt(18 + 6 * (selected + unit.level + 1))}%</b></p>}
        <p><b>강화 비용</b> {quote.currency} {quote.cost}개 · 보유 {quote.available}개
          {unit.level >= 100000 ? " · 최대 레벨" : quote.remaining > 0 ? " · " + quote.remaining + "개 부족" : ""}</p>
        {full && !worn && <div className="crewReplace">
          <b>빈 자리가 없습니다. 교체할 {groupName[k]}을 선택하십시오.</b>
          <div>{list.map((i) => <button key={i} aria-pressed={replace === i} onClick={() => { setReplace(i); setNotice(""); }}>{units[i].name}</button>)}</div>
        </div>}
        {next && <div className="crewPreview">
          <b>{worn ? "해제" : replace !== undefined ? "교체" : slotVerb} 시 변화</b>
          {deltaRows.length ? <dl>{deltaRows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.before}{row.suffix} → {row.after}{row.suffix}</dd></div>)}</dl> :
            <p>표시 능력치 변화 없음. 스킬 시전이나 펫 공격 편성은 달라질 수 있습니다.</p>}
        </div>}
        <p className="crewFeedback" role="status">{notice}</p>
        <div className="actions crewActions">
          <button disabled={!quote.offered} onClick={() => change((x) => {
            const old = x[k][selected].level;
            strengthen(x, k, selected);
            if (x[k][selected].level > old) setNotice("Lv." + x[k][selected].level + " 강화 완료");
          }, "level")}>Lv.{unit.level + 1} 강화</button>
          <button className="primary" disabled={full && !worn && replace === undefined} onClick={() => {
            change((x) => {
              if (applyFormation(x, k, selected, worn ? undefined : replace)) setNotice(
                worn ? slotVerb + " 해제 완료" : replace !== undefined ? units[replace].name + " 교체 완료" : slotVerb + " 완료");
            }); setReplace(undefined);
          }}>{worn ? slotVerb + " 해제" : replace !== undefined ? "교체 확정" : slotVerb + "하기"}</button>
        </div>
      </div>}
    </Dialog>}
  </>;
}
