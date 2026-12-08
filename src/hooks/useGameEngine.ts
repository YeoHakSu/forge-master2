import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { ensureLegacy, recordProgress } from "../engine/legacy";
import { away, tick } from "../engine/loop";
import { fresh, validate, spawn } from "../engine/world";
import { zero } from "../data/gameData";
import { play, unlockSound, type Cue } from "../utils/sound";
import type { World } from "../types/game";
const key = "epoch-forge-v2";
function persist(g: World) {
  g.saved = Date.now();
  localStorage.setItem(key, JSON.stringify(g));
}
function load() {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const g = validate(JSON.parse(raw));
      away(g, now);
      persist(g);
      return g;
    }
    const old = JSON.parse(localStorage.getItem("ember-forge-v1") || "null"),
      g = fresh(now);
    if (old && Number.isFinite(old.coins) && Array.isArray(old.gear)) {
      g.gold += Math.max(0, old.coins);
      g.level = Math.max(1, Math.min(24, Math.floor(old.level) || 1));
      old.gear
        .slice(0, 3)
        .forEach((x: { grade: number; power: number } | null, i: number) => {
          if (!x || !Number.isFinite(x.power)) return;
          const st = zero();
          if (i === 1) st.hp = x.power * 5;
          else st.atk = x.power;
          const slot = [0, 2, 7][i];
          g.gear[slot] = {
            slot,
            era: 0,
            grade: Math.max(0, Math.min(3, x.grade | 0)),
            level: 1,
            stats: st,
          };
        });
      const previous = old.growth;
      if (previous) {
        for (const k of ["skills", "pets"] as const) {
          const which = k === "skills" ? 0 : 1;
          const levels = previous.levels?.[which];
          if (Array.isArray(levels))
            levels.slice(0, g[k].length).forEach((level, i) => {
              g[k][i].level = Math.max(0, Math.min(10000, Number(level) | 0));
            });
          const equipped = previous.equipped?.[which];
          if (Array.isArray(equipped))
            g.loadout[k] = equipped
              .filter((i: number) => g[k][i]?.level > 0)
              .slice(0, 3);
        }
        if (Array.isArray(previous.wallet)) {
          g.skillTickets += Math.max(0, (previous.wallet[0] | 0) >> 1);
          g.eggs += Math.max(0, (previous.wallet[1] | 0) >> 1);
          g.points += Math.max(0, previous.wallet[2] | 0);
        }
        if (Array.isArray(previous.research)) {
          g.points += previous.research.reduce(
            (n: number, v: number) => n + Math.max(0, v | 0),
            0,
          );
        }
        if (Array.isArray(previous.eggs)) g.eggs += previous.eggs.length;
      }
      g.points += Math.max(0, old.stage | 0);
      g.note =
        "기존 골드와 장비를 계승하고 진행 스테이지를 연구 포인트로 교환했습니다.";
      spawn(g);
      persist(g);
    }
    return g;
  } catch {
    return fresh(now);
  }
}
export function useEngineProvider() {
  const [game, setGame] = useState(() => {const g=load();ensureLegacy(g);recordProgress(g);return g;}),
    ref = useRef(game),
    [storageError, setError] = useState("");
  const publish = () => {recordProgress(ref.current);setGame({ ...ref.current });};
  const save = useCallback(() => {
    try {
      persist(ref.current);
      setError("");
      return true;
    } catch {
      setError("저장 공간을 사용할 수 없습니다. JSON으로 내보내세요.");
      return false;
    }
  }, []);
  function change(action: (g: World) => void, cue?: Cue) {
    unlockSound();
    const g = ref.current,
      old = g.serial,
      lvl = g.level;
    ensureLegacy(g);
    action(g);
    recordProgress(g);
    soundEvents(g, old, lvl, cue);
    save();
    publish();
  }
  function soundEvents(g: World, old: number, lvl: number, cue?: Cue) {
    if (g.serial !== old)
      play(g.loot.some((x) => x.grade >= 4) ? "rare" : "hammer", g.mute, g.era);
    else if (lvl !== g.level) play("level", g.mute);
    else if (cue) play(cue, g.mute);
  }
  useEffect(() => {
    let last = Date.now(),
      lastSave = last;
    const id = setInterval(() => {
      if (document.hidden) return;
      const now = Date.now(),
        g = ref.current,
        dt = Math.min(1, (now - last) / 1000),
        serial = g.serial,
        lvl = g.level,
        hit = g.fight.hit.id,
        inExpedition = !!g.activity;
      last = now;
      ensureLegacy(g,now);
      tick(g, Math.max(0, dt), now);
      soundEvents(g, serial, lvl);
      if (hit !== g.fight.hit.id)
        play(g.fight.hit.kind === "skill" ? "skill" : "hit", g.mute);
      if ((inExpedition && !g.activity) || now - lastSave >= 5000) {
        recordProgress(g);
        save();
        lastSave = now;
      }
      publish();
    }, 200);
    const visibility = () => {
      if (document.hidden) save();
      else {
        last = Date.now();
        ensureLegacy(ref.current,last);
        away(ref.current, last);
        recordProgress(ref.current);
        save();
        publish();
      }
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", save);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", save);
    };
  }, [save]);
  function restore(raw: string) {
    const g = validate(JSON.parse(raw));
    away(g, Date.now());
    ensureLegacy(g);recordProgress(g);
    ref.current = g;
    const saved = save();
    publish();
    return saved;
  }
  function reset() {
    ref.current = fresh();ensureLegacy(ref.current);recordProgress(ref.current);
    save();
    publish();
  }
  function exportSave() {
    save();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(ref.current, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "epoch-forge-save.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return { game, change, save, restore, reset, exportSave, storageError };
}
export const GameContext = createContext<ReturnType<
  typeof useEngineProvider
> | null>(null);
export function useGameEngine() {
  const value = useContext(GameContext);
  if (!value) throw Error("Game provider required");
  return value;
}
