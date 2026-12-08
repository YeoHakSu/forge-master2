import { expeditionEnemyHP, expeditionTitle, remainingSeconds } from "../engine/expedition";
import { rivalCP } from "../engine/growth";
import { battlePosition } from "../engine/eraRoute";
import { useEffect, useRef } from "react";
import { Crown, Flag } from "lucide-react";
import {
  catalog,
  eras,
  monsters,
  palette,
  regions,
  skillCooldown,
} from "../data/gameData";
import { num, stageName } from "../utils/format";
import { useGameEngine } from "../hooks/useGameEngine";
import { spawn, stats, MAX_STAGE } from "../engine/world";
import type { World } from "../types/game";
type Point = [number, number];
function landscape(
  c: CanvasRenderingContext2D,
  g: World,
  t: number,
  width: number,
) {
  c.save();
  c.scale(width / 480, 1);
  const color = palette[g.era],
    sci = g.era >= 5;
  function shape(points: Point[], fill: string) {
    c.fillStyle = fill;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  }
  function circle(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  const sky = c.createLinearGradient(0, 0, 0, 186);
  sky.addColorStop(0, "#171b31");
  sky.addColorStop(0.68, color);
  sky.addColorStop(1, "#282932");
  c.fillStyle = sky;
  c.fillRect(0, 0, 480, 186);
  for (let i = 0; i < 32; i++)
    circle((i * 71) % 480, (i * 29) % 98, 0.5 + (i % 2) * 0.3, "#efdcb780");
  // Long cloud bands and a changing skyline give each age its own horizon.
  for (let i = 0; i < 4; i++) {
    const x = ((i * 157 + t * 1.1) % 640) - 80,
      y = 28 + i * 11;
    shape(
      [
        [x, y],
        [x + 21, y - 2],
        [x + 43, y - 1],
        [x + 59, y - 4],
        [x + 96, y],
        [x + 52, y + 2],
      ],
      "#b8a3a51f",
    );
  }
  const glow = c.createRadialGradient(353, 53, 4, 353, 53, 62);
  glow.addColorStop(0, "#ffe1a9");
  glow.addColorStop(0.36, "#efba8566");
  glow.addColorStop(1, "#ffc87600");
  c.fillStyle = glow;
  c.fillRect(280, 0, 145, 124);
  circle(353, 53, 19, "#f4d5aa");
  for (let layer = 0; layer < 3; layer++) {
    const pts: Point[] = [[-20, 170]];
    for (let i = -1; i < 25; i++) {
      const x = i * 24 - ((t * (layer + 1) * 1.6) % 24);
      pts.push([
        x,
        74 +
          layer * 20 +
          Math.sin(i * 1.4 + layer) * 12 +
          Math.cos(i * 0.7) * 12,
      ]);
    }
    pts.push([520, 180]);
    shape(pts, ["#79677a", "#4d475b", "#343544"][layer]);
  }
  // Silhouettes are drawn behind the combat lane so damage remains legible.
  if (g.era === 0 || g.era === 1) {
    for (const x of [34, 62, 404, 426]) {
      const y = 119 + (x % 7),
        h = 13 + (x % 11);
      shape(
        [
          [x - 13, y],
          [x, y - h],
          [x + 17, y],
        ],
        g.era === 0 ? "#483a3e" : "#58463c",
      );
      shape(
        [
          [x, y - h],
          [x + 2, y],
          [x + 17, y],
        ],
        "#665048",
      );
      shape(
        [
          [x - 3, y],
          [x + 1, y - 9],
          [x + 6, y],
        ],
        "#252732",
      );
    }
  }
  if (g.era === 2 || g.era === 3) {
    for (let i = 0; i < 4; i++) {
      const x = 210 + i * 18;
      c.fillStyle = "#3a3947";
      c.fillRect(x, 85, 13, 28);
      for (let k = 0; k < 3; k++) c.fillRect(x + k * 5, 81, 3, 6);
    }
  }
  if (g.era === 4) {
    for (let i = 0; i < 4; i++) {
      const x = 240 + i * 19;
      c.fillStyle = "#433e44";
      c.fillRect(x, 62 + i * 6, 8, 54);
      for (let j = 0; j < 3; j++)
        circle(x + 4 + j * 5, 61 + i * 6 - j * 5, 5 + j, "#a6a1a333");
    }
  }
  if (g.era === 7) {
    c.strokeStyle = "#e2cefa99";
    c.beginPath();
    c.ellipse(353, 53, 35, 5, -0.2, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 0; i < 11; i++) {
    const x = ((i * 61 + 520 - ((t * 3) % 61)) % 550) - 35,
      y = 139 + Math.sin(i * 3) * 7,
      h = 28 + ((i * 17) % 54);
    if (sci || g.era >= 3) {
      c.fillStyle = "#292b3a";
      c.fillRect(x, y - h, 11 + (i % 3) * 4, h);
      c.fillStyle = color;
      for (let n = 1; n < h / 8; n++) c.fillRect(x + 3, y - n * 8, 2, 2);
    } else {
      shape(
        [
          [x - 5, y],
          [x + 6, y - h],
          [x + 15, y - h - 8],
          [x + 13, y],
          [x + 4, y + 5],
        ],
        "#323140",
      );
      shape(
        [
          [x + 6, y - h],
          [x + 15, y - h - 8],
          [x + 11, y - 8],
        ],
        "#61515a",
      );
    }
  }
  shape(
    [
      [0, 142],
      [50, 137],
      [126, 143],
      [188, 135],
      [267, 138],
      [328, 132],
      [398, 140],
      [480, 134],
      [480, 186],
      [0, 186],
    ],
    "#282632",
  );
  shape(
    [
      [0, 155],
      [80, 147],
      [159, 150],
      [260, 142],
      [350, 148],
      [480, 141],
      [480, 154],
      [330, 158],
      [216, 153],
      [99, 163],
      [0, 167],
    ],
    "#5c4741",
  );
  for (let i = 0; i < 34; i++) {
    const x = (i * 97 + 500 - ((t * 5) % 500)) % 500;
    shape(
      [
        [x, 155 + (i % 27)],
        [x + 7, 151 + (i % 27)],
        [x + 15, 154 + (i % 27)],
      ],
      "#413946",
    );
  }
  c.restore();
  const actorScale = Math.min(1, width / 480);
  c.translate(0, 145 * (1 - actorScale));
  c.scale(actorScale, actorScale);
  width /= actorScale;
  const offset = (width - 480) / 2;
  c.translate(offset, 0);
  if (g.era >= 1) {
    c.fillStyle = "#4e3a35";
    c.fillRect(-offset + width * 0.17, 109, 12, 15);
    circle(
      -offset + width * 0.17 + 6,
      118,
      3.3 + Math.sin(t * 8) * 0.65,
      "#ffb75e",
    );
  }
  const pulse = Math.max(0, 1 - g.combatTime / 0.24),
    stride = Math.sin(t * 4);
  function figure(x: number, y: number, scale: number, draw: () => void) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    draw();
    c.restore();
  }
  // Ground shadows and glowing fissures anchor the figures to the path.
  for (const x of [130, 345]) {
    c.fillStyle = "#17182170";
    c.beginPath();
    c.ellipse(x, 146, 27, 3.5, 0, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 6; i++) {
    const x = 25 + i * 83;
    shape(
      [
        [x, 168],
        [x + 9, 165],
        [x + 14, 166],
        [x + 23, 162],
        [x + 15, 168],
        [x + 9, 167],
      ],
      "#ac745c77",
    );
  }
  const mx = g.loadout.mounts[0],
    heroX = 127 + pulse * 17;
  if (mx !== undefined)
    figure(heroX, 145, 1, () => {
      const mechanical = mx >= 3;
      c.fillStyle = [
        "#846052",
        "#654b42",
        "#946951",
        "#848998",
        "#7d91ac",
        "#78afbf",
      ][mx];
      c.fillRect(-22, -14, 43, 12);
      if (mechanical) {
        for (const x of [-14, 14])
          circle(x, 0, 6, mx === 5 ? "#75f5e1" : "#242632");
        shape(
          [
            [-28, -13],
            [0, -18],
            [25, -15],
            [36, -5],
            [5, -7],
          ],
          "#9ab4c1",
        );
      } else {
        if (mx === 2 || mx === 1) {
          shape(
            [
              [22, -22],
              [34, -31],
              [29, -18],
            ],
            "#dbb583",
          );
          shape(
            [
              [-16, -13],
              [-18, -20],
              [-8, -17],
            ],
            "#c1a078",
          );
        }
        shape(
          [
            [10, -12],
            [16, -27],
            [28, -25],
            [34, -17],
            [20, -15],
          ],
          "#a88061",
        );
        for (const x of [-16, 12]) c.fillRect(x, -4, 4, 10);
      }
    });
  figure(heroX, 145 + (mx === undefined ? 0 : -14), 1, () => {
    const armor = [
      "#b79c83",
      "#c79157",
      "#a7b4bf",
      "#c8bb9c",
      "#a39076",
      "#819789",
      "#9e93cc",
      "#a6dde3",
    ][g.era];
    shape(
      [
        [-6, -38],
        [-19, -32],
        [-32, -10],
        [-14, -15],
        [-3, -22],
      ],
      "#ae513a",
    );
    shape(
      [
        [-9, -22],
        [0, -22],
        [-3, -3],
        [-13, 0],
      ],
      "#464150",
    );
    shape(
      [
        [1, -21],
        [10, -18],
        [14, -3],
        [5, -2],
      ],
      "#252834",
    );
    shape(
      [
        [-10, -37],
        [4, -40],
        [14, -32],
        [8, -17],
        [-7, -19],
        [-13, -28],
      ],
      armor,
    );
    shape(
      [
        [-11, -36],
        [-3, -39],
        [6, -35],
        [-1, -28],
        [-13, -29],
      ],
      "#ead0a3",
    );
    shape(
      [
        [-8, -44],
        [-2, -54],
        [8, -52],
        [14, -42],
        [7, -37],
        [-5, -38],
      ],
      "#626374",
    );
    shape(
      [
        [-3, -51],
        [6, -51],
        [12, -45],
        [-4, -43],
      ],
      armor,
    );
    c.fillStyle = g.era > 4 ? "#6df6f0" : "#ffc888";
    c.fillRect(4, -43, 8, 2);
    // Belt, boot plates, layered pauldron and face make the silhouette readable at phone scale.
    shape(
      [
        [-8, -22],
        [9, -23],
        [8, -19],
        [-7, -18],
      ],
      "#514338",
    );
    c.fillStyle = "#d4a66a";
    c.fillRect(-1, -22, 4, 4);
    shape(
      [
        [-10, -8],
        [-4, -7],
        [-5, -2],
        [-13, 0],
      ],
      armor,
    );
    shape(
      [
        [6, -9],
        [12, -9],
        [15, -3],
        [6, -3],
      ],
      armor,
    );
    shape(
      [
        [-11, -37],
        [-5, -41],
        [4, -39],
        [6, -35],
        [-5, -32],
      ],
      "#b89c7d",
    );
    shape(
      [
        [-5, -49],
        [6, -52],
        [11, -49],
        [1, -48],
      ],
      "#ede4cb",
    );
    c.fillStyle = "#292831";
    c.fillRect(3, -44, 8, 3);
    if (g.era >= 3) {
      shape(
        [
          [-9, -48],
          [-8, -56],
          [0, -60],
          [8, -58],
          [0, -54],
        ],
        g.era >= 6 ? "#58f3dd" : "#be5c4a",
      );
    }
    c.save();
    c.translate(9, -29);
    c.rotate(-0.4 + pulse * 1.3);
    shape(
      [
        [0, 2],
        [14, 1],
        [17, -4],
        [2, -4],
      ],
      armor,
    );
    shape(
      [
        [12, -3],
        [14, -6],
        [33, -26],
        [35, -33],
        [23, -26],
        [10, -9],
      ],
      g.era >= 6 ? "#90fff0" : "#e2d4bb",
    );
    if (g.era < 2)
      shape(
        [
          [20, -15],
          [27, -30],
          [37, -31],
          [34, -21],
        ],
        "#b6a6a0",
      );
    c.restore();
  });
  for (const [j, i] of g.loadout.pets.entries()) {
    const x = 89 - j * 18,
      y = 140 + Math.sin(t * 4 + j) * 3;
    circle(
      x,
      y,
      6,
      ["#e39d6e", "#96bd85", "#94b9d2", "#cbb778", "#ada8e8", "#66c5cf"][i],
    );
    shape(
      [
        [x - 6, y],
        [x - 8, y - 10],
        [x - 1, y - 4],
      ],
      "#e8c497",
    );
    circle(x + 3, y - 2, 1, "#292332");
  }
  const boss = g.stage % 10 === 0 || g.activity?.mode === 2,
    approach = Math.max(0, 1 - (g.activity?.time ?? g.fight.elapsed) / 0.65);
  figure(
    342 + approach * (85 + Math.max(0, offset)) + pulse * 5,
    145 + stride,
    boss ? 1.25 : 1,
    () => {
      if (g.activity?.mode === 0) {
        shape(
          [
            [-27, -33],
            [19, -36],
            [28, -27],
            [27, -3],
            [-25, 0],
          ],
          "#a66a43",
        );
        shape(
          [
            [-27, -32],
            [18, -36],
            [28, -28],
            [-17, -23],
          ],
          "#e5bc74",
        );
        c.fillStyle = "#473842";
        c.fillRect(-25, -21, 52, 3);
        c.fillStyle = "#efd197";
        c.fillRect(-4, -22, 7, 9);
        return;
      }
      if (g.activity?.mode === 3) {
        shape(
          [
            [-10, -39],
            [0, -44],
            [15, -34],
            [10, -18],
            [-8, -17],
          ],
          "#807292",
        );
        shape(
          [
            [-8, -43],
            [-4, -52],
            [7, -50],
            [10, -40],
          ],
          "#bfacbc",
        );
        shape(
          [
            [-8, -19],
            [-1, -19],
            [-6, -1],
            [-16, -1],
          ],
          "#4a485a",
        );
        shape(
          [
            [3, -20],
            [11, -19],
            [18, -3],
            [8, -2],
          ],
          "#514b5a",
        );
        shape(
          [
            [-5, -34],
            [-12, -30],
            [-39, -48],
            [-29, -35],
            [-12, -23],
          ],
          "#c7bed6",
        );
        return;
      }
      const hide =
        g.activity?.mode === 0
          ? "#ca9254"
          : g.activity?.mode === 1
            ? "#678775"
            : color;
      shape(
        [
          [-22, -26],
          [-11, -42],
          [8, -43],
          [24, -30],
          [23, -15],
          [8, -10],
          [-9, -14],
          [-28, -17],
        ],
        hide,
      );
      shape(
        [
          [-24, -26],
          [-31, -30],
          [-35, -15],
          [-23, -10],
          [-12, -19],
        ],
        "#776c72",
      );
      shape(
        [
          [-24, -27],
          [-36, -40],
          [-30, -24],
        ],
        "#ead2a0",
      );
      shape(
        [
          [6, -39],
          [18, -51],
          [15, -34],
        ],
        "#c3a281",
      );
      shape(
        [
          [14, -16],
          [24, -21],
          [28, -4],
          [16, 0],
        ],
        "#4c4753",
      );
      shape(
        [
          [-15, -18],
          [-5, -15],
          [-10, -2],
          [-21, -2],
        ],
        "#5c5257",
      );
      shape(
        [
          [-14, -34],
          [-2, -41],
          [11, -37],
          [2, -28],
        ],
        "#ddd2ad80",
      );
      circle(-26, -21, 2.2, "#ffbb67");
      shape(
        [
          [-14, -32],
          [-9, -37],
          [-1, -34],
          [-5, -26],
        ],
        "#e4b995",
      );
      shape(
        [
          [4, -34],
          [16, -36],
          [12, -26],
          [4, -23],
        ],
        "#66565b",
      );
      shape(
        [
          [-3, -22],
          [8, -27],
          [6, -17],
          [-6, -14],
        ],
        "#4a404a",
      );
      shape(
        [
          [-22, -17],
          [-18, -16],
          [-20, -11],
        ],
        "#eed3ab",
      );
      if (boss)
        for (let i = 0; i < 3; i++)
          shape(
            [
              [-12 + i * 9, -39],
              [-10 + i * 9, -53 - i * 2],
              [-3 + i * 9, -40],
            ],
            "#f2c683",
          );
    },
  );
  if (g.loadout.pets.length && g.petTime < 0.3) {
    for (let j = 0; j < g.loadout.pets.length; j++) {
      const progress = g.petTime / 0.3;
      circle(
        82 - j * 18 + progress * (248 + j * 18),
        136 - Math.sin(progress * Math.PI) * 16,
        2.6,
        ["#ff985e","#82c878","#99e4ff","#f4d36c","#bf9af5","#78aaff"][g.loadout.pets[j]],
      );
    }
  }
  if (g.fight.hit.kind === "skill" && g.fight.hit.amount > 0) {
    const effect = g.lastSkill % 3;
    c.save();
    c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 15);
    c.strokeStyle = ["#a4dbff", "#ffa977", "#cda3fc"][effect];
    c.lineWidth = 2;
    if (effect === 0) {
      c.beginPath();
      [
        [146, 109],
        [220, 88],
        [212, 105],
        [263, 83],
        [256, 103],
        [320, 116],
      ].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    } else if (effect === 1) {
      for (let i = 0; i < 3; i++)
        shape(
          [
            [294 + i * 19, 84],
            [316 + i * 13, 103],
            [319 + i * 13, 114],
          ],
          "#ffbc82",
        );
    } else {
      c.beginPath();
      c.ellipse(330, 117, 25, 13, -0.42, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }
  if (pulse > 0.25) {
    const skill = g.fight.hit.kind === "skill";
    c.strokeStyle = skill ? "#b0edff" : "#ffe0b7";
    c.lineWidth = skill ? 3 : 1.5;
    c.beginPath();
    c.moveTo(155, 113);
    c.quadraticCurveTo(219, skill ? 63 : 102, 317, 118);
    c.stroke();
  }
  for (let i = 0; i < 14; i++)
    circle(
      (47 * i + t * (4 + (i % 4))) % 480,
      173 - ((t * 8 + i * 17) % 88),
      0.7,
      "#ffd49499",
    );
}
export default function BattleScene() {
  const { game: g, change } = useGameEngine(),
    canvas = useRef<HTMLCanvasElement>(null),
    current = useRef(g);
  current.current = g;
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d");
    if (!ctx) return;
    let raf = 0, lastFrame = -100;
    const draw = (ms: number) => {
      const lowPower = current.current.lowPower || matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (document.hidden || ms - lastFrame < (lowPower ? 65 : 30)) {
        raf = requestAnimationFrame(draw);
        return;
      }
      lastFrame = ms;
      const d = Math.min(lowPower ? 1 : 2, window.devicePixelRatio || 1),
        w = Math.round(el.clientWidth * d),
        h = Math.round(el.clientHeight * d);
      if (w && h) {
        if (el.width !== w || el.height !== h) {
          el.width = w;
          el.height = h;
        }
        ctx.setTransform(h / 186, 0, 0, h / 186, 0, 0);
        landscape(ctx, current.current, ms / 1000, (w * 186) / h);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  const boss = g.stage % 10 === 0,
    a = g.activity,
    target = a ? expeditionEnemyHP(a.mode, g.petStage, a.mode === 3 ? rivalCP(g, a.opponent) : 0, a.kills) : g.fight.target,
    hit = g.fight.hit, position = battlePosition(g.stage, g.cleared, g.farm, MAX_STAGE);
  return (
    <div className={"scene" + (a ? " expScene" : "")} id="campaign-battle" role="region" aria-label={a ? "원정 전투" : "본편 전투"} tabIndex={-1}>
      <canvas ref={canvas} aria-label="시대별 자동 전투" />
      <div className="sceneHeading">
        <span className="eyebrow">
          <i /> {eras[g.era]} 시대
        </span>
        <strong>{a ? expeditionTitle(a.mode, a.opponent) : regions[g.era]}</strong>
      </div>
      <div className="stageTag" aria-label={a ? "원정 시간" : position.label + " · " + stageName(g.stage)}>
        {(!a ? boss : a.mode === 2) ? <Crown size={13} /> : <Flag size={12} />} {a ? (a.mode === 3 ? "AI 결투" : "던전") : stageName(g.stage)}{" "}
        <small>
          {a
            ? remainingSeconds(a.time) + "s"
            : boss
              ? Math.ceil(30 - g.fight.elapsed) + "s"
              : g.wave + 1 + "/3"}
        </small>
      </div>
      <div className="battleBars">
        <div>
          <span>
            {
              [
                "개척자",
                "청동 전사",
                "철의 파수꾼",
                "은빛 기사",
                "증기 사수",
                "특수 요원",
                "네온 기사",
                "양자 항해사",
              ][g.era]
            }
          </span>
          <meter max={stats(g).hp} value={a?.hp ?? g.fight.hp} />
        </div>
        {a?.mode === 0 ? <div className="expBattleDamage"><span>누적 피해 {num(a.total)}</span></div> : <div>
          <span>{a ? "원정 상대" : monsters[g.era]}</span>
          <meter
            className="red"
            max={Math.max(1, target)}
            value={Math.max(0, a?.enemy ?? g.fight.enemy)}
          />
        </div>}
      </div>
      {((boss && !a) || a?.mode === 2) && (
        <div className="skillBoss">
          <span>
            {boss && !a && g.fight.elapsed % 5.4 >= 4.05 ? "강공격 준비! · " : "수호 보스 · "}
            HP {num(Math.max(0,a?.enemy ?? g.fight.enemy))} ·{" "}
            {Math.max(0, Math.ceil(30 - (a?.time ?? g.fight.elapsed)))}초
          </span>
          <meter
            className="red"
            max={Math.max(1, target)}
            value={Math.max(0, a?.enemy ?? g.fight.enemy)}
          />
        </div>
      )}
      {hit.id > 0 && (
        <b key={hit.id} className={"damage " + hit.kind}>
          {hit.label} {hit.amount ? num(hit.amount) : ""}
          {g.lastHeal >= 1 && <em>+{num(g.lastHeal)}</em>}
        </b>
      )}
      {position.retry && !a && (
        <button
          className="retry" id="campaign-retry"
          aria-label={"보스 재도전 · " + stageName(g.stage + 1)}
          onClick={() =>
            change((s) => {
              s.stage++;
              s.wave = 0;
              s.farm = false;
              spawn(s);
            })
          }
        >
          <span>보스 재도전</span><small>{stageName(g.stage + 1)}</small>
        </button>
      )}
      <div className="cooldowns">
        {g.loadout.skills.map((i) => (
          <span key={i} title={catalog.skills[i].name}>
            {catalog.skills[i].icon}
            <progress
              value={skillCooldown[i] - g.fight.cd[i]}
              max={skillCooldown[i]}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
