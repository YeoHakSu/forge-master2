import { dailyRun } from "../engine/daily";
import { slots, grades, colors } from "../data/gameData";
import { num } from "./format";
export async function downloadDailyCard(day: string, choices: string) {
  const r = dailyRun(day, choices),
    c = document.createElement("canvas");
  c.width = 900;
  c.height = 610;
  const ctx = c.getContext("2d");
  if (!ctx) return;
  const grad = ctx.createLinearGradient(0, 0, 900, 610);
  grad.addColorStop(0, "#302b36");
  grad.addColorStop(1, "#151b24");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 900, 610);
  ctx.strokeStyle = "#967652";
  ctx.strokeRect(19, 19, 862, 572);
  function text(s: string, x: number, y: number, size: number, color: string) {
    ctx!.fillStyle = color;
    ctx!.font = "bold " + size + "px system-ui";
    ctx!.fillText(s, x, y);
  }
  text("EPOCH FORGE   /   " + day, 52, 76, 23, "#deb88c");
  text("오늘의 대장간", 52, 145, 48, "#fff2df");
  text(
    r.win
      ? "보스 격파  " + r.time.toFixed(1) + "초"
      : "누적 피해  " + num(r.damage),
    52,
    223,
    39,
    "#edc387",
  );
  r.g.gear.forEach((item, i) => {
    const x = 54 + (i % 4) * 200,
      y = 300 + Math.floor(i / 4) * 82;
    text(slots[i], x, y, 18, "#a9a8ad");
    text(
      item ? grades[item.grade] : "빈 슬롯",
      x,
      y + 34,
      24,
      item ? colors[item.grade] : "#87848b",
    );
  });
  text("전투력 " + num(r.cp) + "    ·    망치 20개", 52, 506, 23, "#d5ddd8");
  text(
    "forge-master2.vercel.app / 같은 날, 같은 장비 후보",
    52,
    554,
    20,
    "#c1afa2",
  );
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve));
  if (!blob) return;
  const a = document.createElement("a"),
    url = URL.createObjectURL(blob);
  a.href = url;
  a.download = "epoch-forge-" + day + ".png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
