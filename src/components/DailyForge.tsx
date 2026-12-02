import { downloadDailyCard } from "../utils/dailyCard";
import { useEffect, useState } from "react";
import { Anvil, Share2, Trophy } from "lucide-react";
import { dailyRun, koreaDay, validDay } from "../engine/daily";
import { grades, materials, slots, colors, statNames } from "../data/gameData";
import { num } from "../utils/format";
import { cp, stats } from "../engine/world";
import { itemIcons } from "./Controls";
export async function shareText(title: string, text: string, url: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  await navigator.clipboard.writeText(url);
}
export default function DailyForge() {
  const params = new URLSearchParams(location.search),
    raw = params.get("daily"),
    [day] = useState(() => (validDay(raw) ? raw! : koreaDay())),
    key = "epoch-daily-v1:" + day;
  const [choices, set] = useState(() => {
      try {
        const s = sessionStorage.getItem(key) || "";
        return /^[01]{0,20}$/.test(s) ? s : "";
      } catch {
        return "";
      }
    }),
    [message, notify] = useState("");
  const run = dailyRun(day, choices),
    done = choices.length === 20,
    item = run.cards[choices.length],
    code = params.get("r"),
    friend = code && /^[01]{20}$/.test(code) ? dailyRun(day, code) : null;
  const storageKey = "epoch-daily-records:" + day;
  const [records, setRecords] = useState<string[]>([]);
  useEffect(() => {
    let old: string[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(stored))
        old = stored
          .filter((s) => typeof s === "string" && /^[01]{20}$/.test(s))
          .slice(0, 20);
    } catch {}
    const all = [
      ...new Set([
        ...old,
        ...(friend ? [code!] : []),
        ...(done ? [choices] : []),
      ]),
    ]
      .map((c) => ({ c, r: dailyRun(day, c) }))
      .sort(
        (a, b) =>
          Number(b.r.win) - Number(a.r.win) ||
          (a.r.win ? a.r.time - b.r.time : b.r.damage - a.r.damage),
      )
      .slice(0, 20)
      .map((x) => x.c);
    setRecords(all);
    try {
      localStorage.setItem(storageKey, JSON.stringify(all));
    } catch {}
  }, [day, code, done, choices, storageKey]);
  const desc = (r: typeof run) =>
    r.win
      ? "보스 격파 · " + r.time.toFixed(1) + "초"
      : "보스 피해 " + num(r.damage) + " / 2.4K";
  function choose(s: string) {
    set(s);
    try {
      sessionStorage.setItem(key, s);
    } catch {}
  }
  const url = new URL("/", location.origin);
  url.searchParams.set("daily", day);
  if (done) url.searchParams.set("r", choices);
  const Icon = item ? itemIcons[item.slot] : Trophy;
  return (
    <div className="dailyPage">
      <header>
        <Anvil />
        <b>오늘의 대장간</b>
        <a href="/">본편 열기 ↗</a>
      </header>
      <main>
        <small>{day} · 한국 시간</small>
        <h1>
          망치 스무 개로
          <br />
          수호자를 쓰러뜨리세요.
        </h1>
        <p>
          오늘의 장비 후보와 보스는 모두 같습니다. 각 장비를 장착하거나 넘기면
          마지막에 자동으로 결투합니다.
        </p>
        {friend && <p className="friend">친구 기록 · {desc(friend)}</p>}
        <div className="dailyCard">
          <small>
            {done ? "원정 결과" : "망치 " + (choices.length + 1) + " / 20"}
          </small>
          <Icon size={48} />
          <h2 style={{ color: item ? colors[item.grade] : undefined }}>
            {done ? desc(run) : materials[item.era] + " " + slots[item.slot]}
          </h2>
          {item && (
            <>
              <b>
                {grades[item.grade]} · 전투력 {run.cp} →{" "}
                {cp(stats(run.g, item))}
              </b>
              <p>
                {Object.entries(item.stats)
                  .filter(([, v]) => v)
                  .map(
                    ([k, v]) =>
                      statNames[k as keyof typeof statNames] +
                      " " +
                      (["atk", "hp", "def"].includes(k)
                        ? num(v)
                        : Math.round(v * 100) + "%"),
                  )
                  .join(" · ")}
              </p>
            </>
          )}
          {done && (
            <p>
              {run.g.gear
                .filter(Boolean)
                .map((x) => slots[x!.slot] + " " + grades[x!.grade])
                .join(" · ")}
            </p>
          )}
        </div>
        {done ? (
          <div className="actions">
            <button onClick={() => choose("")}>다시 도전</button>
            <button
              className="primary"
              onClick={async () => {
                try {
                  await shareText("오늘의 대장간", desc(run), url.href);
                  notify("결과 공유 링크가 준비되었습니다.");
                } catch {
                  notify(url.href);
                }
              }}
            >
              <Share2 size={16} /> 결과 공유
            </button>
          </div>
        ) : (
          <div className="actions">
            <button onClick={() => choose(choices + "0")}>넘기기</button>
            <button className="primary" onClick={() => choose(choices + "1")}>
              장착
            </button>
          </div>
        )}
        {done && (
          <button
            className="wide"
            onClick={() => void downloadDailyCard(day, choices)}
          >
            결과 카드 이미지 저장
          </button>
        )}
        {records.length > 0 && (
          <section className="dailyRecords">
            <h3>이 기기의 오늘 기록</h3>
            <small>직접 플레이하거나 공유 링크로 연 기록을 비교합니다.</small>
            {records.slice(0, 5).map((c, i) => (
              <p key={c}>
                {i + 1}위 · {desc(dailyRun(day, c))}{" "}
                {c === code ? "· 공유 기록" : ""}
              </p>
            ))}
          </section>
        )}
        <p role="status">{message}</p>
      </main>
    </div>
  );
}
