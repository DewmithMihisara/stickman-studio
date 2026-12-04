import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const SETS = ["studio", "office", "finance", "home", "city"] as const;
export type SetName = (typeof SETS)[number];

// wall meets floor here, a little behind the character's feet
export const WALL = 1330;
const INK = "#2b2b2b";
const ink = { stroke: INK, strokeWidth: 5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const Plant: React.FC<{ x: number; s?: number }> = ({ x, s = 1 }) => (
  <g transform={`translate(${x} ${WALL}) scale(${s})`}>
    {[-60, -25, 15, 50, -40, 35].map((a, i) => (
      <g key={i} transform={`translate(0 -150) rotate(${a}) translate(0 ${-60 - (i % 3) * 30})`}>
        <ellipse rx={26} ry={52} fill={i % 2 ? "#7ea865" : "#6a9455"} {...ink} strokeWidth={4} />
        <path d="M0 -44 L0 44" stroke="#4f7440" strokeWidth={3} />
      </g>
    ))}
    <path d="M0 -150 L0 -40" stroke="#4f7440" strokeWidth={6} />
    <path d="M-52 -130 L52 -130 L40 0 L-40 0 Z" fill="#c8794a" {...ink} />
    <rect x={-58} y={-146} width={116} height={22} rx={5} fill="#b5683c" {...ink} />
  </g>
);

const Bookshelf: React.FC<{ x: number }> = ({ x }) => {
  const colors = ["#c0504d", "#4f81bd", "#9bbb59", "#e0a43a", "#8064a2", "#4bacc6"];
  return (
    <g transform={`translate(${x} ${WALL})`}>
      <rect x={-90} y={-330} width={180} height={330} fill="#a8754a" {...ink} />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x={-76} y={-316 + r * 104} width={152} height={90} fill="#f3e6cf" {...ink} strokeWidth={3} />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const h = 62 + ((k * 7 + r * 3) % 4) * 7;
            return (
              <rect
                key={k}
                x={-70 + k * 24}
                y={-316 + r * 104 + 90 - h}
                width={20}
                height={h}
                fill={colors[(k + r * 2) % colors.length]}
                {...ink}
                strokeWidth={2.5}
                transform={k === 5 && r === 1 ? `rotate(14 ${-70 + k * 24} ${-226 + r * 104})` : undefined}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
};

const Frame: React.FC<{ x: number; y: number; w?: number; h?: number; kind?: "hills" | "chart" }> = ({
  x,
  y,
  w = 170,
  h = 130,
  kind = "hills",
}) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 ${-h / 2 - 34} L${-26} ${-h / 2} M0 ${-h / 2 - 34} L26 ${-h / 2}`} stroke={INK} strokeWidth={3} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#8a5a36" {...ink} />
    <rect x={-w / 2 + 14} y={-h / 2 + 14} width={w - 28} height={h - 28} fill="#eef5f7" {...ink} strokeWidth={3} />
    {kind === "hills" ? (
      <g>
        <path d={`M${-w / 2 + 14} ${h / 2 - 20} L${-20} ${-6} L10 ${20} L40 ${-14} L${w / 2 - 14} ${h / 2 - 22} L${w / 2 - 14} ${h / 2 - 14} L${-w / 2 + 14} ${h / 2 - 14} Z`} fill="#7ea865" {...ink} strokeWidth={3} />
        <circle cx={w / 2 - 40} cy={-h / 2 + 38} r={11} fill="#f2c14e" stroke={INK} strokeWidth={2.5} />
      </g>
    ) : (
      <path d={`M${-w / 2 + 26} ${h / 2 - 28} L${-20} ${4} L8 ${16} L${w / 2 - 30} ${-h / 2 + 30} M${w / 2 - 30} ${-h / 2 + 30} l-18 2 M${w / 2 - 30} ${-h / 2 + 30} l-2 18`} fill="none" stroke="#3a6ea5" strokeWidth={6} strokeLinecap="round" />
    )}
  </g>
);

const Clock: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={52} fill="#ffffff" {...ink} strokeWidth={7} />
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d="M0 -42 L0 -34" stroke={INK} strokeWidth={4} transform={`rotate(${i * 30})`} />
    ))}
    <path d="M0 0 L0 -30 M0 0 L22 8" stroke={INK} strokeWidth={5} strokeLinecap="round" />
  </g>
);

const Desk: React.FC<{ x: number; flip?: boolean }> = ({ x, flip = false }) => (
  <g transform={`translate(${x} ${WALL}) scale(${flip ? -1 : 1} 1)`}>
    <rect x={-170} y={-170} width={340} height={26} rx={4} fill="#9b6b43" {...ink} />
    <path d="M-150 -144 L-150 0 M150 -144 L150 0" stroke={INK} strokeWidth={10} />
    <rect x={40} y={-144} width={100} height={100} fill="#8a5d3a" {...ink} />
    <path d="M50 -96 L130 -96" stroke={INK} strokeWidth={3} />
    <rect x={-80} y={-310} width={170} height={115} rx={8} fill="#4a5566" {...ink} />
    <rect x={-68} y={-298} width={146} height={91} rx={4} fill="#9cc7e6" />
    <path d="M5 -195 L5 -170 M-25 -172 L35 -172" stroke={INK} strokeWidth={8} />
    <rect x={-120} y={-186} width={90} height={14} rx={3} fill="#d9d9d9" {...ink} strokeWidth={3} />
    <g transform="translate(-230 0)">
      <rect x={-50} y={-250} width={100} height={110} rx={18} fill="#56606f" {...ink} />
      <rect x={-60} y={-140} width={120} height={26} rx={10} fill="#56606f" {...ink} />
      <path d="M0 -114 L0 -40 M-44 -10 L0 -40 L44 -10" stroke={INK} strokeWidth={7} fill="none" />
      <circle cx={-44} cy={-6} r={7} fill={INK} />
      <circle cx={44} cy={-6} r={7} fill={INK} />
    </g>
  </g>
);

const Skyline: React.FC<{ y0: number; y1: number; x0: number; x1: number; tone?: number }> = ({ y0, y1, x0, x1, tone = 0 }) => {
  const fills = ["#a9b8c8", "#c6b59f", "#b9a08c", "#9fb0a3", "#c9c1b3"];
  const out: React.ReactNode[] = [];
  let x = x0;
  let k = tone;
  while (x < x1) {
    const w = 70 + ((k * 37) % 60);
    const h = (y1 - y0) * (0.45 + ((k * 53) % 50) / 100);
    out.push(
      <g key={k}>
        <rect x={x} y={y1 - h} width={w} height={h} fill={fills[k % fills.length]} {...ink} strokeWidth={3.5} />
        {Array.from({ length: Math.floor(h / 46) }, (_, r) =>
          [0, 1].map((c) => (
            <rect key={`${r}-${c}`} x={x + 12 + c * (w / 2 - 6)} y={y1 - h + 16 + r * 46} width={w / 2 - 24} height={22} fill="#eaf1f6" stroke={INK} strokeWidth={2} />
          )),
        )}
      </g>,
    );
    x += w + 6;
    k++;
  }
  return <g>{out}</g>;
};

const Window: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  const id = `win-${x}-${y}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={id}>
          <rect width={w} height={h} />
        </clipPath>
      </defs>
      <rect width={w} height={h} fill="#cfe6f3" />
      <g clipPath={`url(#${id})`}>
        <Skyline x0={-10} x1={w + 10} y0={h * 0.3} y1={h + 4} />
        <circle cx={w * 0.25} cy={h * 0.82} r={h * 0.16} fill="#7ea865" {...ink} strokeWidth={3} />
      </g>
      <rect width={w} height={h} fill="none" stroke="#3b4048" strokeWidth={16} />
      <path d={`M${w / 2} 0 L${w / 2} ${h} M0 ${h * 0.45} L${w} ${h * 0.45}`} stroke="#3b4048" strokeWidth={10} />
      <rect x={-16} y={h} width={w + 32} height={16} fill="#e8e2d6" {...ink} strokeWidth={3} />
    </g>
  );
};

const ChartBoard: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-150} y={-110} width={300} height={220} rx={8} fill="#2f3338" {...ink} />
    <rect x={-134} y={-94} width={268} height={188} fill="#eef3f6" />
    {[-60, -20, 20, 60].map((g) => (
      <path key={g} d={`M-124 ${g} L124 ${g}`} stroke="#c9d3db" strokeWidth={2} />
    ))}
    <path d="M-118 70 L-70 30 L-30 48 L20 -10 L52 6 L110 -70" fill="none" stroke="#2c3e50" strokeWidth={9} strokeLinejoin="round" />
    <path d="M110 -70 L82 -66 M110 -70 L106 -42" stroke="#2c3e50" strokeWidth={9} strokeLinecap="round" />
  </g>
);

const Coins: React.FC<{ x: number; y: number; n: number }> = ({ x, y, n }) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: n }, (_, i) => (
      <ellipse key={i} cx={0} cy={-i * 11} rx={24} ry={9} fill="#e9b949" {...ink} strokeWidth={3} />
    ))}
  </g>
);

const Counter: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${WALL})`}>
    <rect x={-180} y={-190} width={360} height={190} fill="#a87a50" {...ink} />
    <rect x={-196} y={-206} width={392} height={22} rx={4} fill="#8b6040" {...ink} />
    <path d="M-180 -120 L180 -120" stroke="#8b6040" strokeWidth={4} />
    <rect x={-70} y={-252} width={140} height={44} rx={6} fill="#f4efe3" {...ink} strokeWidth={4} />
    <text x={0} y={-221} textAnchor="middle" fontFamily="Arial Black, sans-serif" fontSize={22} fill={INK}>
      FINANCE
    </text>
    <Coins x={110} y={-212} n={5} />
    <Coins x={150} y={-212} n={3} />
    <Coins x={-120} y={-212} n={4} />
  </g>
);

const Armchair: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${WALL})`}>
    <rect x={-110} y={-270} width={220} height={170} rx={50} fill="#d2a066" {...ink} />
    <rect x={-120} y={-130} width={240} height={90} rx={24} fill="#c8925a" {...ink} />
    <rect x={-150} y={-190} width={60} height={150} rx={28} fill="#d2a066" {...ink} />
    <rect x={90} y={-190} width={60} height={150} rx={28} fill="#d2a066" {...ink} />
    <path d="M-110 -40 L-114 0 M110 -40 L114 0" stroke={INK} strokeWidth={9} />
  </g>
);

const Lamp: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${WALL})`}>
    <path d="M0 -330 L0 -10 M-34 0 L34 0" stroke={INK} strokeWidth={7} />
    <path d="M-54 -320 L54 -320 L34 -400 L-34 -400 Z" fill="#f6d89a" {...ink} />
  </g>
);

const Fireplace: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${WALL})`}>
    <rect x={-150} y={-260} width={300} height={260} fill="#d9cfc2" {...ink} />
    <rect x={-170} y={-280} width={340} height={26} rx={4} fill="#8b6040" {...ink} />
    <path d="M-80 0 L-80 -150 Q0 -190 80 -150 L80 0 Z" fill="#3a3330" {...ink} />
    <path d="M-30 -10 Q-40 -60 -6 -90 Q-10 -50 14 -60 Q30 -40 20 -10 Z" fill="#f08a3c" stroke="#c95f22" strokeWidth={3} />
    <circle cx={0} cy={-400} r={70} fill="#dfeef4" stroke="#8b6040" strokeWidth={12} />
  </g>
);

const SideTable: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${WALL})`}>
    <ellipse cx={0} cy={-130} rx={70} ry={16} fill="#8b6040" {...ink} />
    <path d="M-40 -120 L-50 0 M40 -120 L50 0" stroke={INK} strokeWidth={7} />
    <rect x={-14} y={-176} width={30} height={34} rx={4} fill="#f4efe3" {...ink} strokeWidth={3.5} />
    <path d="M16 -168 q14 2 0 18" fill="none" stroke={INK} strokeWidth={3.5} />
  </g>
);

const StreetLamp: React.FC<{ x: number }> = ({ x }) => (
  <g transform={`translate(${x} ${WALL + 40})`}>
    <path d="M0 0 L0 -520" stroke="#2f3338" strokeWidth={12} />
    <rect x={-22} y={-580} width={44} height={60} rx={8} fill="#f6e3a1" {...ink} />
    <path d="M-30 -584 L30 -584 L0 -606 Z" fill="#2f3338" />
  </g>
);

const Tree: React.FC<{ x: number; s?: number }> = ({ x, s = 1 }) => (
  <g transform={`translate(${x} ${WALL + 20}) scale(${s})`}>
    <path d="M0 0 L0 -160" stroke="#7a5233" strokeWidth={16} />
    <circle cx={0} cy={-230} r={90} fill="#7ea865" {...ink} />
    <circle cx={-56} cy={-180} r={56} fill="#6a9455" {...ink} />
    <circle cx={58} cy={-186} r={52} fill="#6a9455" {...ink} />
  </g>
);

const Rug: React.FC = () => <ellipse cx={540} cy={WALL + 120} rx={330} ry={52} fill="#7e9cc0" opacity={0.55} {...ink} strokeWidth={4} />;

type FloorKind = "line" | "wood" | "tile" | "street";

const Floor: React.FC<{ kind: FloorKind; dark: boolean }> = ({ kind, dark }) => {
  if (kind === "line") return <path d={`M0 ${WALL} L1080 ${WALL}`} stroke={dark ? "#e8ecf5" : INK} strokeWidth={5} opacity={0.6} />;
  const fill = { wood: "#d8b58a", tile: "#dfe4e8", street: "#cfcac2" }[kind];
  const vp = { x: 540, y: WALL - 520 };
  const rays = Array.from({ length: 15 }, (_, i) => -900 + i * 205);
  const rows = kind === "wood" ? [WALL + 40, WALL + 110, WALL + 210, WALL + 350] : [WALL + 60, WALL + 160, WALL + 310];
  return (
    <g opacity={dark ? 0.35 : 1}>
      <rect x={0} y={WALL} width={1080} height={1920 - WALL} fill={fill} />
      <clipPath id={`floor-${kind}`}>
        <rect x={0} y={WALL} width={1080} height={1920 - WALL} />
      </clipPath>
      <g clipPath={`url(#floor-${kind})`} stroke="rgba(60,40,20,0.28)" strokeWidth={4}>
        {rays.map((bx) => (
          <path key={bx} d={`M${vp.x} ${vp.y} L${bx} 1920`} />
        ))}
        {rows.map((y) => (
          <path key={y} d={`M0 ${y} L1080 ${y}`} />
        ))}
      </g>
      <rect x={0} y={WALL - 14} width={1080} height={16} fill={kind === "street" ? "#9b9590" : "#efe8da"} stroke={INK} strokeWidth={3} />
    </g>
  );
};

const SET_FLOOR: Record<SetName, FloorKind> = { studio: "line", office: "wood", finance: "tile", home: "wood", city: "street" };

const Pieces: React.FC<{ set: SetName }> = ({ set }) => {
  switch (set) {
    case "office":
      return (
        <g>
          <Window x={720} y={420} w={300} h={330} />
          <Clock x={540} y={300} />
          <Frame x={170} y={640} kind="chart" />
          <Plant x={100} s={1.1} />
          <Desk x={880} />
        </g>
      );
    case "finance":
      return (
        <g>
          <ChartBoard x={220} y={640} />
          <Clock x={900} y={420} />
          <Plant x={90} />
          <Counter x={860} />
        </g>
      );
    case "home":
      return (
        <g>
          <Frame x={540} y={330} w={200} h={140} />
          <Lamp x={70} />
          <Armchair x={210} />
          <SideTable x={370} />
          <Fireplace x={870} />
          <Rug />
        </g>
      );
    case "city":
      return (
        <g>
          <rect x={0} y={560} width={1080} height={WALL - 560} fill="#d6e8f2" opacity={0.7} />
          <Skyline x0={-20} x1={1100} y0={560} y1={WALL - 10} tone={2} />
          <Tree x={150} s={0.9} />
          <Tree x={980} s={0.8} />
          <StreetLamp x={860} />
          <g transform={`translate(110 ${WALL + 40})`}>
            <path d="M0 0 L0 -300" stroke="#2f3338" strokeWidth={8} />
            <rect x={-36} y={-360} width={72} height={64} rx={8} fill="#3a6ea5" {...ink} />
            <rect x={-18} y={-344} width={36} height={22} rx={4} fill="#ffffff" />
          </g>
        </g>
      );
    default:
      return (
        <g>
          <Frame x={250} y={700} />
          <Bookshelf x={190} />
          <Plant x={60} s={0.9} />
          <Desk x={860} />
          <Rug />
        </g>
      );
  }
};

/** Background set for a scene, drawn behind the character. */
export const SetScene: React.FC<{ set: SetName; dark: boolean; age: number }> = ({ set, dark, age }) => {
  const { fps } = useVideoConfig();
  const rise = spring({ frame: age, fps, config: { damping: 16, stiffness: 110 } });
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <Floor kind={SET_FLOOR[set]} dark={dark} />
      <g opacity={dark ? 0.55 : 0.92} transform={`translate(0 ${(1 - rise) * 40})`}>
        <Pieces set={set} />
      </g>
    </svg>
  );
};

const BURST_COLORS = ["#ff5a36", "#ffb02e", "#7b3fe4", "#2f7de1", "#ff2d6f", "#ffd23f"];

/** Comic burst behind the character for big moments. */
export const Burst: React.FC<{ age: number; x: number }> = ({ age, x }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: age, fps, config: { damping: 10, stiffness: 160 } });
  const fade = interpolate(age, [0, 4], [0, 1], { extrapolateRight: "clamp" });
  const rays = 28;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: fade }}>
      <g transform={`translate(${x} 880) scale(${0.3 + 0.7 * s}) rotate(${frame * 0.6})`}>
        <circle r={1800} fill="#fff3dc" />
        {Array.from({ length: rays }, (_, i) => {
          const a0 = (i / rays) * Math.PI * 2;
          const a1 = ((i + 0.55) / rays) * Math.PI * 2;
          const r = 1800;
          return (
            <path
              key={i}
              d={`M0 0 L${Math.cos(a0) * r} ${Math.sin(a0) * r} L${Math.cos(a1) * r} ${Math.sin(a1) * r} Z`}
              fill={BURST_COLORS[i % BURST_COLORS.length]}
            />
          );
        })}
        <path
          d={Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const r = i % 2 ? 170 : 300;
            return `${i ? "L" : "M"}${Math.cos(a) * r} ${Math.sin(a) * r}`;
          }).join(" ") + " Z"}
          fill="#fff7d6"
          stroke={INK}
          strokeWidth={6}
        />
      </g>
    </svg>
  );
};
