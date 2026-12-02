import type { Group, Stats, Unit } from "../types/game.ts";
export const slots = [
  "무기",
  "투구",
  "갑옷",
  "장갑",
  "신발",
  "방패",
  "반지",
  "목걸이",
];
export const grades = [
  "일반",
  "고급",
  "희귀",
  "영웅",
  "전설",
  "신화",
  "불멸",
  "궁극",
  "SSS",
];
export const colors = [
  "#9ca3af",
  "#22c55e",
  "#3b82f6",
  "#a855f7",
  "#f97316",
  "#ef4444",
  "#06b6d4",
  "#eab308",
  "#ff9bec",
];
export const mult = [1, 1.4, 2, 3.2, 5.5, 10, 18, 32, 60];
export const eras = [
  "원시",
  "청동기",
  "철기",
  "중세",
  "산업",
  "현대",
  "사이버펑크",
  "양자/우주",
];
export const materials = [
  "흑요석",
  "청동",
  "흑철",
  "은강",
  "증기강",
  "티타늄",
  "네온 합금",
  "양자 결정",
];
export const regions = [
  "불씨 협곡",
  "황동 평원",
  "철광 요새",
  "잿빛 성채",
  "증기 항만",
  "전파 기지",
  "네온 하층가",
  "성운 관문",
];
export const palette = [
  "#bc7546",
  "#aa8c55",
  "#7f8f9c",
  "#827197",
  "#a47559",
  "#607f90",
  "#b45daa",
  "#787fe0",
];
export const eraGate = [0, 4, 12, 22, 32, 42, 52, 62];
export const monsters = [
  "현무암 파수꾼",
  "구리뿔 야수",
  "철갑 거수",
  "성문 감시자",
  "용광로 골렘",
  "장갑 드론",
  "프리즘 사냥꾼",
  "중력 파수꾼",
];
export const statNames: Record<keyof Stats, string> = {
  atk: "공격",
  hp: "체력",
  def: "방어",
  crit: "치명 확률",
  critDmg: "치명 피해",
  speed: "공격 속도",
  drain: "흡혈",
  dodge: "회피",
  skill: "스킬 피해",
};
export const zero = (): Stats => ({
  atk: 0,
  hp: 0,
  def: 0,
  crit: 0,
  critDmg: 0,
  speed: 0,
  drain: 0,
  dodge: 0,
  skill: 0,
});
function units(names: string[], icons: string[], effects: string[]): Unit[] {
  return names.map((name, i) => ({
    name,
    icon: icons[i],
    effect: effects[i % effects.length],
  }));
}
export const catalog: Record<Group, Unit[]> = {
  skills: units(
    [
      "불씨 파동",
      "유성 낙하",
      "광폭화",
      "번개 사슬",
      "방어막",
      "양자 빔",
      "서리 가시",
      "태양창",
      "중력장",
      "별가루 폭풍",
      "철의 맹세",
      "균열 폭발",
    ],
    ["✹", "☄", "✦", "ϟ", "⬡", "⌁", "❄", "✧", "◎", "✺", "◇", "✴"],
    [
      "직격 피해",
      "강력한 일격",
      "피해 및 2초 공격 속도 증가",
      "연쇄 피해",
      "피해·체력 15% 회복·2초 피해 감소",
      "관통 피해",
      "피해 및 1.1초 적 공격 동결",
      "강력한 일격",
      "피해 및 1.1초 적 공격 동결",
      "광역 피해",
      "피해·체력 15% 회복·2초 피해 감소",
      "강력한 일격",
    ],
  ),
  pets: units(
    ["잿불 여우", "이끼 거북", "서리 매", "황동 벌", "달빛 늑대", "별고래"],
    ["◈", "⬢", "⋎", "✥", "⋀", "◉"],
    [
      "공격 증폭",
      "체력 증폭",
      "치명 증가",
      "공격 속도",
      "흡혈 증가",
      "스킬 증폭",
    ],
  ),
  mounts: units(
    [
      "야생마",
      "전쟁 멧돼지",
      "황혼 황소",
      "강철 바이크",
      "전투 메카",
      "양자 호버",
    ],
    ["♞", "◆", "♉", "⚙", "⬡", "◒"],
    ["탑승 시 공격·체력 증가"],
  ),
};
export const cap = { skills: 5, pets: 3, mounts: 1 };
export const research = [
  "망치 회수",
  "도구 선반",
  "이중 단조",
  "공방 경영",
  "속성 증축",
  "금맥 탐사",
  "원정 보급",
  "정밀 타격",
  "공성술",
  "야수 조련",
];
export const effects = [
  "회복 속도 +15%",
  "망치 한도 +10",
  "추가 장비 확률 +5%",
  "증축 비용 −4%",
  "증축 시간 −5%",
  "전투 골드 +8%",
  "오프라인 수익 +15%",
  "치명 피해 +12%",
  "보스 피해 +8%",
  "펫 피해 +12%",
];
export const prereq = [-1, 0, 0, 1, 3, 1, 5, 2, 7, 2];
export const tiers = ["브론즈", "실버", "골드", "플래티넘", "다이아", "마스터"];
export const dungeon = ["골드 러시", "좀비 침략", "펫 알 수호전"];
export function odds(level: number) {
  const weights = [56, 28, 12, 3.5, 0.48, 0.018, 0.0018, 0.00018, 0.00002].map(
    (w, i) => w * Math.pow(1 + Math.min(level - 1, 60) * 0.12, i),
  );
  const total = weights.reduce((a, b) => a + b);
  return weights.map((w) => w / total);
}
export const skillCooldown = [3, 7, 5, 6, 9, 8, 4, 7, 8, 6, 9, 10];
export const skillScale = [
  1.2, 3, 1.8, 2.3, 1.1, 2.7, 1.4, 2.4, 2.5, 2.1, 1.4, 3.5,
];
export const groups = ["skills", "pets", "mounts"] as const;
export const enemyHP = (s: number) =>
  Math.round(60 * 1.19 ** s * (s % 10 === 0 ? 4.5 : 1));
export const enemyATK = (s: number) => 8 * 1.16 ** s * (s % 10 === 0 ? 1.6 : 1);
export const smithCost = (l: number) =>
  l < 4 ? [0, 25, 30, 40][l] : Math.round(75 * 1.42 ** (l - 4));
export const forgeGate = [1, 4, 6, 9, 12, 16, 20, 24];
export const drawLevel = (pulls: number) =>
  Math.min(10, 1 + Math.floor(pulls / 20));
export const rarityOf = (index: number) => Math.min(8, Math.floor(index / 2));
export const opponentNames = [
  "Ash Warden",
  "Nova Vale",
  "Iron Finch",
  "Vesper",
  "Orion",
];
export type GoalKey =
  | "forged"
  | "worn"
  | "level"
  | "cleared"
  | "skillPulls"
  | "petSlots"
  | "era";
export interface Goal {
  key: GoalKey;
  target: number;
  label: string;
}
export const quests: Goal[] = [
  { key: "forged", target: 3, label: "장비 3회 단조" },
  { key: "worn", target: 1, label: "장비 1개 장착" },
  { key: "level", target: 2, label: "대장간 Lv.2 달성" },
  { key: "cleared", target: 5, label: "1-5 돌파" },
  { key: "skillPulls", target: 10, label: "스킬 10회 소환" },
  { key: "petSlots", target: 1, label: "펫 편성" },
  ...Array.from({ length: 7 }, (_, i): Goal[] => [
    {
      key: "forged",
      target: 12 * (i + 1),
      label: "장비 " + 12 * (i + 1) + "회 단조",
    },
    {
      key: "level",
      target: 4 + i * 3,
      label: "대장간 Lv." + (4 + i * 3) + " 달성",
    },
    { key: "cleared", target: 10 * (i + 1), label: i + 1 + "장 보스 격파" },
    {
      key: "skillPulls",
      target: 20 * (i + 1),
      label: "스킬 " + 20 * (i + 1) + "회 소환",
    },
  ]).flat(),
];
