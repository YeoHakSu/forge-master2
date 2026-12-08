import EraArtwork from "./components/EraArtwork";
import { remainingSeconds } from "./engine/expedition";
import { eraReward, eraRoute } from "./engine/eraRoute";
import { LegacyHub, LegacyButton } from "./components/LegacyHub";
import { TransferIn, TransferOut } from "./components/DeviceTransfer";
import { EraPath, FieldDesk } from "./components/FieldDesk";
import { forge, resolveLoot } from "./engine/forge";
import { grades } from "./data/gameData";
import { useEffect, useRef, useState } from "react";
import {
  Anvil,
  Atom,
  BookOpenCheck,
  Castle,
  ChevronRight,
  Coins,
  Compass,
  Flame,
  Gem,
  Hammer,
  Hexagon,
  KeyRound,
  PawPrint,
  Settings2,
  Sparkles,
} from "lucide-react";
import { useGameEngine } from "./hooks/useGameEngine";
import BattleScene from "./components/BattleScene";
import ForgeTab, { Loot } from "./components/ForgeTab";
import CompanionTab from "./components/CompanionTab";
import TechTab from "./components/TechTab";
import DungeonLeagueTab from "./components/DungeonLeagueTab";
import SummonTab from "./components/SummonTab";
import { Dialog } from "./components/Controls";
import { claim, questValue, questReward, hammerCap, upgradeCost, eraPerks } from "./engine/world";
import { eras, quests, groups, prereq } from "./data/gameData";
import { num } from "./utils/format";
import type { Tab } from "./types/game";
const tabs: Tab[] = ["대장간", "스킬/펫", "연구", "던전/리그", "소환/상점"];

function Settings({
  close,
  compact,
  toggle,
}: {
  close: () => void;
  compact: boolean;
  toggle: () => void;
}) {
  const { game: g, change, save, reset, restore, exportSave } = useGameEngine(),
    file = useRef<HTMLInputElement>(null),
    [message, set] = useState(""),
    [confirm, setConfirm] = useState(false),
    [pendingImport, setPendingImport] = useState<string | null>(null);
  return (
    <Dialog title="게임 설정" close={close}>
      <div className="settings">
        <a href="/?daily=today">오늘의 도전 ↗</a>
        <button onClick={toggle}>
          {compact ? "기본 보기" : "작은 창 모드"}
        </button>
        <button
          onClick={() => {
            set(save() ? "이 기기에 진행을 저장했습니다." : "저장에 실패했습니다. JSON으로 백업해 주세요.");
          }}
        >
          지금 저장
        </button>
        <TransferOut />
        <button onClick={exportSave}>세이브 JSON 내보내기</button>
        <button onClick={() => file.current?.click()}>JSON 불러오기</button>
        <input
          aria-label="세이브 JSON 파일"
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={async (e) => {
            const input = e.currentTarget,
              f = input.files?.[0];
            if (!f) return;
            try {
              if (f.size > 1000000) throw Error("1MB 이하 파일을 선택하세요.");
              const contents = await f.text();
              const data: unknown = JSON.parse(contents);
              if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("세이브 JSON 형식이 아닙니다.");
              setPendingImport(contents);
              set("");
            } catch (err) {
              set(err instanceof Error ? err.message : "읽기 실패");
            }
            input.value = "";
          }}
        />
        {pendingImport !== null && <section className="settingsConfirm" aria-label="불러오기 확인">
          <p>이 파일의 진행으로 현재 진행을 교체하시겠습니까?</p>
          <button onClick={() => { try { set(restore(pendingImport) ? "세이브를 불러왔습니다." : "진행은 불러왔지만 이 기기에 저장하지 못했습니다."); } catch (err) { set(err instanceof Error ? err.message : "불러오지 못했습니다."); } setPendingImport(null); }}>진행 교체</button>
          <button onClick={() => setPendingImport(null)}>취소</button>
        </section>}
        <button aria-pressed={!g.mute}
          onClick={() =>
            change((x) => {
              x.mute = !x.mute;
            })
          }
        >
          효과음 {g.mute ? "꺼짐" : "켜짐"}
        </button>
        <button aria-pressed={g.lowPower} onClick={() => change(x => { x.lowPower = !x.lowPower; })}>
          절전 모드 {g.lowPower ? "켜짐" : "꺼짐"}
        </button>
        <button
          className="danger"
          onClick={() => {
            if (confirm) {
              reset();
              close();
            } else setConfirm(true);
          }}
        >
          {confirm ? "현재 진행을 지우고 새 게임 시작" : "게임 초기화"}
        </button>
        {confirm && <button onClick={() => setConfirm(false)}>초기화 취소</button>}
      </div>
      <p aria-live="polite">{message}</p>
      <small>진행은 이 기기에 자동 저장됩니다. 오프라인 보상은 최대 12시간입니다.</small>
    </Dialog>
  );
}
export default function App() {
  const { game: g, change, storageError } = useGameEngine(),
    [tab, setTab] = useState(0),
    [hatchShortcut, setHatchShortcut] = useState(0),
    [compact, setCompact] = useState(
      () =>
        matchMedia(
          "(pointer:fine) and (max-width:650px) and (max-height:650px)",
        ).matches,
    ),
    [settings, setSettings] = useState(false),
    [growthMenu, setGrowthMenu] = useState(false),
    [legacyOpen, setLegacyOpen] = useState(false),
    [evolution, setEra] = useState(-1),
    [toast, setToast] = useState(""),
    was = useRef(g.era),
    main = useRef<HTMLElement>(null);
  useEffect(() => {
    if (g.era > was.current) setEra(g.era);
    was.current = g.era;
  }, [g.era]);
  useEffect(() => {
    setToast(g.note);
    if (!g.note) return;
    const id = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(id);
  }, [g.note]);
  useEffect(() => {
    main.current?.scrollTo(0, 0);
    if (tab !== 1) setHatchShortcut(0);
  }, [tab]);
  const live = useRef({ g, tab, change, compact });
  live.current = { g, tab, change, compact };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const x = live.current;
      if (
        e.repeat ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.shiftKey ||
        document.querySelector("dialog[open]") ||
        (e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false]),button,a,summary,[role=button]"))
      )
        return;
      if (
        e.code === "Space" &&
        (x.tab === 0 || x.compact) &&
        !x.g.loot.length
      ) {
        e.preventDefault();
        x.change((s) => forge(s));
      }
      if ((x.tab === 0 || x.compact) && x.g.loot.length && ["KeyE", "KeyS"].includes(e.code)) {
        e.preventDefault();
        x.change((s) => resolveLoot(s, e.code === "KeyE"));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    document.title = g.loot[0]
      ? "◆ " + grades[g.loot[0].grade] + " 장비 확인 | 시대의 모루"
      : "시대의 모루 | Epoch Forge";
  }, [g.loot[0]]);
  function focusUpgrade() {
    setCompact(false);
    setTab(0);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLButtonElement>(".upgrade");
      el?.scrollIntoView({ block: "nearest" });
      el?.focus();
    });
  }
  function focusBattle() {
    setCompact(false);
    requestAnimationFrame(() => {
      const el = document.getElementById(g.farm ? "campaign-retry" : "campaign-battle");
      el?.focus();
    });
  }
  const nextEra = eraRoute(g);
  const q = quests[g.quest],
    value = questValue(g),
    reward = questReward(g),
    ready = q && value >= q.target;
  return (
    <div
      className={
        "app " +
        (tab === 0 ? "forgeView " : "") +
        (compact ? "compact " : "") +
        (g.lowPower ? "lowPower " : "") +
        (g.loot[0]?.grade >= 4 ? "rareFlash" : "")
      }
    >
      <header>
        <div className="brand">
          <div className="brandMark">
            <Flame size={23} />
          </div>
          <div>
            <strong>EPOCH FORGE</strong>
            <small>시대의 모루</small>
          </div>
        </div>
        <div className="topActions">
          <button aria-label="게임 설정" onClick={() => setSettings(true)}>
            <Settings2 />
          </button>
        </div>
      </header>
      <div className="wallet" role="group" aria-label="보유 재화">
        {[
          [Coins, g.gold, "골드"],
          [Hammer, g.hammers, "망치"],
          [Gem, g.gems, "젬"],
          [Hexagon, g.points, "연구점"],
          [KeyRound, g.keys, "열쇠"],
        ].map(([Icon, v, name], i) => {
          const I = Icon as typeof Coins;
          return (
            <span
              key={i}
              title={String(name) + (i === 1 ? " / " + hammerCap(g) : "")}
              aria-label={name + " " + v}
            >
              <I size={14} aria-hidden="true" />
              <span className="walletValue"><small>{String(name)}</small><strong>{num(Number(v))}{i === 1 ? "/" + hammerCap(g) : ""}</strong></span>
            </span>
          );
        })}
      </div>
      <BattleScene />
      <EraPath forge={focusUpgrade} battle={focusBattle} />
      {!compact && <LegacyButton open={()=>setLegacyOpen(true)} />}
      <button
        className={"guide " + (ready ? "ready" : "")}
        disabled={!q}
        onClick={() => {
          if (ready) change(claim, "level");
          else if (q?.key === "level") focusUpgrade();
          else if (q?.key === "cleared") focusBattle();
          else {
            setCompact(false);
            setTab(q?.key === "skillPulls" ? 4 : q?.key === "petSlots" ? 1 : 0);
          }
        }}
      >
        <BookOpenCheck size={19} aria-hidden="true" />
        <span>
          <small>{q ? "가이드 · "+(g.quest+1)+"/"+quests.length : "가이드"}</small>
          {q ? q.label : "모든 가이드 완료"}
          {ready && reward && <small className="guideReward">골드 +{reward.gold} · 젬 +{reward.gems}{reward.hammers > 0 ? " · 망치 +"+reward.hammers : ""} · 연구점 +{reward.points}{reward.keys ? " · 열쇠 +1" : ""}</small>}
        </span>
        <b>
          {ready
            ? "보상 수령"
            : q
              ? Math.min(value, q.target) + " / " + q.target
              : "완료"}
        </b>
        {q && <ChevronRight size={15} aria-hidden="true" />}
      </button>
      {compact && (
        <div className="compactActions">
          <button
            disabled={!!g.loot.length || g.hammers < 1}
            onClick={() => change((x) => forge(x))}
          >
            망치질 · {g.hammers}
          </button>
          <button
            onClick={() =>
              change((x) => {
                if (x.resumePending || x.auto) {
                  x.auto = false;
                  x.resumePending = false;
                } else x.auto = true;
              })
            }
          >
            자동 단조 {g.auto || g.resumePending ? "끄기" : "켜기"}
          </button>
        </div>
      )}
      <div className="workspace" id="game-workspace">
        <main ref={main}>
          {
            [
              <ForgeTab />,
              <CompanionTab key={hatchShortcut} initialGroup={hatchShortcut ? "pets" : "skills"} />,
              <TechTab />,
              <DungeonLeagueTab onForge={focusUpgrade} onHatch={() => {
                setHatchShortcut(n => n + 1);
                setTab(1);
                requestAnimationFrame(() => requestAnimationFrame(() => {
                  const hatch = document.getElementById("crew-hatchery");
                  hatch?.scrollIntoView({ block: "nearest" });
                  hatch?.focus({ preventScroll: true });
                }));
              }} />,
              <SummonTab />,
            ][tab]
          }
          {storageError && <p role="alert">{storageError}</p>}
        </main>
        <aside className={g.loot.length ? "hasLoot" : ""}>
          {g.loot.length ? <Loot /> : <FieldDesk />}
        </aside>
      </div>
      <nav aria-label="주 메뉴">
        {(
          [
            ["대장간", Anvil, 0],
            ["성장", Atom, 1],
            ["원정", Castle, 3],
          ] as const
        ).map(([label, Icon, i]) => {
          const active = i === 1 ? [1, 2, 4].includes(tab) : tab === i;
          return (
            <button
              key={i}
              className={active ? "active" : ""}
              aria-pressed={active}
              aria-controls="game-workspace"
              aria-haspopup={i === 1 ? "dialog" : undefined}
              aria-expanded={i === 1 ? growthMenu : undefined}
              onClick={() => (i === 1 ? setGrowthMenu(true) : setTab(i))}
            >
              <Icon size={20} aria-hidden="true" />
              {label}{i === 3 && g.activity && <small className="expNavBadge" aria-hidden="true">{remainingSeconds(g.activity.time)}초</small>}
            </button>
          );
        })}
      </nav>
      {toast && (
        <div className="toast" role="status" onClick={() => setToast("")}>
          {toast}
        </div>
      )}
      {legacyOpen && <LegacyHub close={()=>setLegacyOpen(false)} />}
      {growthMenu && (
        <Dialog title="성장" close={() => setGrowthMenu(false)}>
          <div className="settings">
            <button onClick={()=>{setGrowthMenu(false);setLegacyOpen(true)}}>성장 기록 · 도감 · 랭킹</button>
            {[1, 2, 4].map((i) => (
              <button
                key={i}
                onClick={() => {
                  setTab(i);
                  setGrowthMenu(false);
                }}
              >
                {tabs[i]}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {settings && (
        <Settings
          compact={compact}
          toggle={() => {
            setCompact(!compact);
            setSettings(false);
          }}
          close={() => setSettings(false)}
        />
      )}
      {g.offline >= 30 && (
        <Dialog
          title="원정대가 돌아왔습니다"
          close={() =>
            change((x) => {
              x.offline = 0;
            })
          }
        >
          <p>{g.offline < 60 ? Math.floor(g.offline) + "초" : Math.floor(g.offline / 60) + "분"} 동안 모은 보상이 지급되었습니다.</p>
          <dl className="offlineBreakdown">
            <div><dt>골드</dt><dd>+{num(g.offlineLoot.gold)}</dd></div>
            <div><dt>망치</dt><dd>+{g.offlineLoot.hammers}</dd></div>
            <div><dt>숙련 EXP</dt><dd>+{num(g.offlineLoot.xp)}</dd></div>
          </dl>
          {nextEra && <p className="routeReward">다음 목표 · {nextEra.name}
            <b>{nextEra.stagesLeft ? "구역 " + nextEra.stagesLeft + "개 남음" : "구역 조건 달성"} · {nextEra.levelsLeft ? "대장간 " + nextEra.levelsLeft + "레벨 남음" : "레벨 조건 달성"}</b>
          </p>}
          <div className="actions routeActions">
            {nextEra && <button className="primary" onClick={() => {
              change((x) => { x.offline = 0; });
              if (nextEra.next === "battle") focusBattle(); else focusUpgrade();
            }}>다음 목표 이어가기</button>}
            <button onClick={() => change((x) => { x.offline = 0; })}>확인</button>
          </div>
        </Dialog>
      )}
      {evolution >= 0 && (
        <Dialog title="시대 진화" close={() => setEra(-1)}>
          <div className="eraReveal"><EraArtwork index={evolution} className="routeArt"/></div>
          <h2>{eras[evolution]} 시대 개막</h2>
          <p>새 시대 효과 · {eraPerks[evolution]}</p>
          <p>새로운 재료와 전장이 열렸습니다. {eraReward.gems}젬과 연구점 {eraReward.points}점을 받았습니다.</p>
          <button className="primary wide" onClick={() => setEra(-1)}>
            새 시대로
          </button>
        </Dialog>
      )}
      <TransferIn />
    </div>
  );
}
