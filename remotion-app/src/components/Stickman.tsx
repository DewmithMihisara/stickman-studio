import React from "react";
import { useCurrentFrame } from "remotion";

export const INK = "#111111";
const SW = 5;

export type Expression = "neutral" | "smug" | "shocked" | "thinking" | "angry";
export type Pose = "idle" | "pointing" | "shrugging" | "running" | "armsUp";
export type HeldProp = "phone" | "coffee" | "money" | "briefcase" | "sign";
export type Accessory =
  | "topHat"
  | "cap"
  | "glasses"
  | "sunglasses"
  | "tie"
  | "crown";
export type Effect = "sweat" | "steam" | "lightbulb" | "question";

export const EXPRESSIONS: Expression[] = [
  "neutral",
  "smug",
  "shocked",
  "thinking",
  "angry",
];
export const POSES: Pose[] = [
  "idle",
  "pointing",
  "shrugging",
  "running",
  "armsUp",
];
export const HELD_PROPS: HeldProp[] = [
  "phone",
  "coffee",
  "money",
  "briefcase",
  "sign",
];
export const ACCESSORIES: Accessory[] = [
  "topHat",
  "cap",
  "glasses",
  "sunglasses",
  "tie",
  "crown",
];
export const EFFECTS: Effect[] = ["sweat", "steam", "lightbulb", "question"];

export type StickmanProps = {
  expression?: Expression;
  pose?: Pose;
  /** Pose to blend from, using poseProgress (0..1). */
  fromPose?: Pose;
  poseProgress?: number;
  facing?: "left" | "right";
  heldProp?: HeldProp;
  signText?: string;
  accessories?: Accessory[];
  effects?: Effect[];
  /** Rendered height in px. Width is height * 5/7. */
  height?: number;
  style?: React.CSSProperties;
};

// Rig
// Angles: 0 = down, 90 = right, -90 = left, 180 = up.
type Limb = [upper: number, lower: number];
type Rig = {
  lean: number;
  bodyY: number;
  shoulderY: number;
  headTilt: number;
  armL: Limb;
  armR: Limb;
  legL: Limb;
  legR: Limb;
};

const rigFor = (pose: Pose, frame: number): Rig => {
  const breath = Math.sin(frame / 14);
  switch (pose) {
    case "idle":
      return {
        lean: 0,
        bodyY: breath * 3,
        shoulderY: 0,
        headTilt: breath * 2,
        armL: [-16 - breath * 3, -6],
        armR: [16 + breath * 3, 6],
        legL: [-12, -4],
        legR: [12, 4],
      };
    case "pointing":
      return {
        lean: -3,
        bodyY: breath * 2,
        shoulderY: 0,
        headTilt: 6,
        armL: [-45, 38], // hand on hip
        armR: [100 + breath * 2, 92 + breath * 2],
        legL: [-15, -6],
        legR: [16, 8],
      };
    case "shrugging": {
      const bounce = Math.abs(Math.sin(frame / 7)) * 6;
      return {
        lean: 0,
        bodyY: 0,
        shoulderY: -8 - bounce,
        headTilt: -9,
        armL: [-68, -148 - bounce],
        armR: [68, 148 + bounce],
        legL: [-10, -4],
        legR: [10, 4],
      };
    }
    case "running": {
      const ph = (frame / 16) * Math.PI * 2;
      const s = Math.sin(ph);
      const thighL = 42 * s;
      const thighR = -42 * s;
      return {
        lean: 12,
        bodyY: -Math.abs(Math.cos(ph)) * 14,
        shoulderY: 0,
        headTilt: 4,
        armL: [-48 * s, -48 * s + 85],
        armR: [48 * s, 48 * s + 85],
        legL: [thighL, thighL - 20 - 28 * (1 - s)],
        legR: [thighR, thighR - 20 - 28 * (1 + s)],
      };
    }
    case "armsUp": {
      const hop = Math.abs(Math.sin(frame / 6));
      return {
        lean: 0,
        bodyY: -hop * 22,
        shoulderY: -4,
        headTilt: Math.sin(frame / 6) * 4,
        // Elbows wide enough to clear the head, forearms up in a V.
        armL: [-122 - hop * 6, -158 - hop * 6],
        armR: [122 + hop * 6, 158 + hop * 6],
        legL: [-16 - hop * 6, -6],
        legR: [16 + hop * 6, 6],
      };
    }
  }
};

const mirror = (r: Rig): Rig => ({
  ...r,
  lean: -r.lean,
  headTilt: -r.headTilt,
  armL: [-r.armR[0], -r.armR[1]],
  armR: [-r.armL[0], -r.armL[1]],
  legL: [-r.legR[0], -r.legR[1]],
  legR: [-r.legL[0], -r.legL[1]],
});

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpLimb = (a: Limb, b: Limb, t: number): Limb => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
const lerpRig = (a: Rig, b: Rig, t: number): Rig => ({
  lean: lerp(a.lean, b.lean, t),
  bodyY: lerp(a.bodyY, b.bodyY, t),
  shoulderY: lerp(a.shoulderY, b.shoulderY, t),
  headTilt: lerp(a.headTilt, b.headTilt, t),
  armL: lerpLimb(a.armL, b.armL, t),
  armR: lerpLimb(a.armR, b.armR, t),
  legL: lerpLimb(a.legL, b.legL, t),
  legR: lerpLimb(a.legR, b.legR, t),
});

type Pt = { x: number; y: number };
const step = (p: Pt, angle: number, len: number): Pt => {
  const r = (angle * Math.PI) / 180;
  return { x: p.x + Math.sin(r) * len, y: p.y + Math.cos(r) * len };
};
const limbPath = (root: Pt, [u, l]: Limb, a: number, b: number) => {
  const mid = step(root, u, a);
  const end = step(mid, l, b);
  return { d: `M${root.x} ${root.y} L${mid.x} ${mid.y} L${end.x} ${end.y}`, end, angle: l };
};

const ink = {
  stroke: INK,
  strokeWidth: SW,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

// Face
const Face: React.FC<{ expression: Expression; frame: number }> = ({
  expression,
  frame,
}) => {
  const cycle = frame % 96;
  const blink = cycle < 4 ? 0.15 : 1;
  const eye = (cx: number, cy: number, ry = 7) => (
    <ellipse cx={cx} cy={cy} rx={6} ry={ry * blink} fill={INK} />
  );
  switch (expression) {
    case "neutral":
      return (
        <g>
          {eye(180, 112)}
          {eye(220, 112)}
          <path d="M184 146 Q200 154 216 146" fill="none" {...ink} />
        </g>
      );
    case "smug":
      return (
        <g>
          {eye(181, 116, 5)}
          {eye(221, 116, 5)}
          <path d="M168 109 L193 111" fill="none" {...ink} />
          <path d="M208 111 L233 109" fill="none" {...ink} />
          <path d="M207 92 Q220 82 234 90" fill="none" {...ink} />
          <path d="M180 146 Q204 156 223 136" fill="none" {...ink} />
        </g>
      );
    case "shocked":
      return (
        <g>
          <circle cx={180} cy={110} r={13} fill="#fff" {...ink} strokeWidth={4} />
          <circle cx={220} cy={110} r={13} fill="#fff" {...ink} strokeWidth={4} />
          <circle cx={180} cy={111} r={5} fill={INK} />
          <circle cx={220} cy={111} r={5} fill={INK} />
          <path d="M166 86 Q180 76 194 86" fill="none" {...ink} />
          <path d="M206 86 Q220 76 234 86" fill="none" {...ink} />
          <ellipse cx={200} cy={152} rx={11} ry={15} fill={INK} />
        </g>
      );
    case "thinking":
      return (
        <g>
          {eye(186, 106)}
          {eye(226, 106)}
          <path d="M168 94 L192 97" fill="none" {...ink} />
          <path d="M210 90 Q223 80 236 88" fill="none" {...ink} />
          <path
            d="M184 150 Q192 144 200 150 Q208 156 216 148"
            fill="none"
            {...ink}
          />
        </g>
      );
    case "angry":
      return (
        <g>
          <path d="M164 94 L194 108" fill="none" {...ink} strokeWidth={7} />
          <path d="M236 94 L206 108" fill="none" {...ink} strokeWidth={7} />
          {eye(182, 118, 6)}
          {eye(218, 118, 6)}
          <path d="M180 156 Q200 138 220 156" fill="none" {...ink} />
          <path
            d="M240 72 l8 8 m0 -8 l-8 8"
            fill="none"
            stroke="#e63946"
            strokeWidth={4}
            strokeLinecap="round"
          />
        </g>
      );
  }
};

// Accessories
export const AccessoryArt: React.FC<{ kind: Accessory }> = ({ kind }) => {
  switch (kind) {
    case "topHat":
      return (
        <g transform="rotate(-8 200 66)">
          <rect x={160} y={4} width={80} height={62} rx={4} fill="#222" {...ink} />
          <rect x={160} y={46} width={80} height={12} fill="#e63946" {...ink} strokeWidth={3} />
          <path d="M132 68 L268 68" {...ink} strokeWidth={9} />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d="M144 96 Q146 50 200 48 Q254 50 256 96 Z" fill="#e63946" {...ink} />
          <path d="M248 94 Q290 92 304 104 L250 106" fill="#c1121f" {...ink} />
          <circle cx={200} cy={48} r={6} fill="#c1121f" {...ink} strokeWidth={3} />
        </g>
      );
    case "glasses":
      return (
        <g fill="none" {...ink} strokeWidth={4}>
          <circle cx={180} cy={112} r={16} />
          <circle cx={220} cy={112} r={16} />
          <path d="M196 110 L204 110 M164 108 L146 102 M236 108 L254 102" />
        </g>
      );
    case "sunglasses":
      return (
        <g>
          <path d="M158 100 L198 100 L194 124 Q178 132 162 122 Z" fill={INK} {...ink} strokeWidth={3} />
          <path d="M202 100 L242 100 L238 122 Q222 132 206 124 Z" fill={INK} {...ink} strokeWidth={3} />
          <path d="M146 100 L254 100" {...ink} strokeWidth={4} />
          <path d="M168 106 L176 106" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    case "tie":
      return (
        <path
          d="M192 184 L208 184 L204 196 L215 258 L200 276 L185 258 L196 196 Z"
          fill="#e63946"
          {...ink}
          strokeWidth={4}
        />
      );
    case "crown":
      return (
        <g transform="rotate(6 200 60)">
          <path
            d="M158 70 L150 22 L176 44 L200 12 L224 44 L250 22 L242 70 Z"
            fill="#ffd23f"
            {...ink}
          />
          <circle cx={200} cy={52} r={6} fill="#e63946" {...ink} strokeWidth={3} />
        </g>
      );
  }
};

// Effects
export const EffectArt: React.FC<{ kind: Effect; frame: number }> = ({ kind, frame }) => {
  switch (kind) {
    case "sweat": {
      const t = (frame % 36) / 36;
      return (
        <path
          transform={`translate(${266} ${96 + t * 40}) scale(${1 - t * 0.3})`}
          d="M0 -18 Q12 0 0 10 Q-12 0 0 -18 Z"
          fill="#6ec6ff"
          opacity={1 - t * 0.6}
          {...ink}
          strokeWidth={4}
        />
      );
    }
    case "steam":
      return (
        <g>
          {[0, 1, 2].map((i) => {
            const t = ((frame + i * 10) % 30) / 30;
            const x = 150 + i * 50 + Math.sin((frame + i * 20) / 5) * 6;
            return (
              <circle
                key={i}
                cx={x}
                cy={40 - t * 70}
                r={10 + t * 16}
                fill="#fff"
                opacity={1 - t}
                {...ink}
                strokeWidth={4}
              />
            );
          })}
        </g>
      );
    case "lightbulb": {
      const glow = 1 + Math.sin(frame / 4) * 0.08;
      return (
        <g transform={`translate(200 -40) scale(${glow})`}>
          {[...Array(8)].map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <path
                key={i}
                d={`M${Math.cos(a) * 44} ${Math.sin(a) * 44 - 6} L${Math.cos(a) * 58} ${Math.sin(a) * 58 - 6}`}
                {...ink}
                strokeWidth={4}
              />
            );
          })}
          <path
            d="M-24 4 Q-34 -32 0 -36 Q34 -32 24 4 L14 16 L-14 16 Z"
            fill="#ffd23f"
            {...ink}
          />
          <rect x={-14} y={16} width={28} height={14} rx={3} fill="#bbb" {...ink} strokeWidth={4} />
        </g>
      );
    }
    case "question": {
      const rot = Math.sin(frame / 5) * 12;
      return (
        <text
          x={0}
          y={0}
          transform={`translate(282 40) rotate(${rot})`}
          fontSize={90}
          fontWeight={900}
          fontFamily="Montserrat, Arial Black, sans-serif"
          fill="#fff"
          stroke={INK}
          strokeWidth={SW}
          paintOrder="stroke"
          strokeLinejoin="round"
          textAnchor="middle"
        >
          ?
        </text>
      );
    }
  }
};

// Held props
export const HeldArt: React.FC<{ kind: HeldProp; signText?: string; frame: number }> = ({
  kind,
  signText,
  frame,
}) => {
  switch (kind) {
    case "phone":
      return (
        <g transform="rotate(-8)">
          <rect x={-16} y={-52} width={32} height={58} rx={6} fill="#2b2d42" {...ink} />
          <rect x={-10} y={-44} width={20} height={36} rx={2} fill="#8ecae6" />
        </g>
      );
    case "coffee":
      return (
        <g>
          <path d="M-20 -40 L20 -40 L14 14 L-14 14 Z" fill="#fff" {...ink} />
          <path d="M-18 -22 L18 -22 L16 -4 L-16 -4 Z" fill="#8d5524" {...ink} strokeWidth={3} />
          <path d="M-24 -40 L24 -40" {...ink} strokeWidth={7} />
          {[-8, 8].map((x, i) => (
            <path
              key={x}
              d={`M${x} -52 q6 -10 0 -20`}
              fill="none"
              {...ink}
              strokeWidth={3}
              opacity={0.5 + 0.5 * Math.sin(frame / 4 + i)}
            />
          ))}
        </g>
      );
    case "money":
      return (
        <g transform={`rotate(${-12 + Math.sin(frame / 3) * 6})`}>
          <rect x={-40} y={-30} width={80} height={46} rx={4} fill="#8bd17c" {...ink} />
          <circle cx={0} cy={-7} r={13} fill="#d8f3c8" {...ink} strokeWidth={3} />
          <text
            x={0}
            y={2}
            textAnchor="middle"
            fontSize={24}
            fontWeight={900}
            fontFamily="Montserrat, Arial Black, sans-serif"
            fill={INK}
          >
            $
          </text>
        </g>
      );
    case "briefcase":
      return (
        <g>
          <path d="M-14 8 L-14 -2 L14 -2 L14 8" fill="none" {...ink} />
          <rect x={-38} y={8} width={76} height={52} rx={6} fill="#8d5524" {...ink} />
          <path d="M-38 28 L38 28" {...ink} strokeWidth={3} />
        </g>
      );
    case "sign":
      return (
        <g>
          <path d="M0 20 L0 -110" {...ink} strokeWidth={8} />
          <rect x={-95} y={-200} width={190} height={96} rx={6} fill="#fff" {...ink} />
          <text
            x={0}
            y={-140}
            textAnchor="middle"
            fontSize={signText && signText.length > 7 ? 26 : 38}
            fontWeight={900}
            fontFamily="Montserrat, Arial Black, sans-serif"
            fill={INK}
          >
            {(signText ?? "!!!").toUpperCase()}
          </text>
        </g>
      );
  }
};

// Stickman
export const Stickman: React.FC<StickmanProps> = ({
  expression = "neutral",
  pose = "idle",
  fromPose,
  poseProgress = 1,
  facing = "right",
  heldProp,
  signText,
  accessories = [],
  effects = [],
  height = 700,
  style,
}) => {
  const frame = useCurrentFrame();
  let rig = rigFor(pose, frame);
  if (fromPose && poseProgress < 1) {
    rig = lerpRig(rigFor(fromPose, frame), rig, poseProgress);
  }
  if (facing === "left") rig = mirror(rig);

  const hip: Pt = { x: 200, y: 370 + rig.bodyY };
  const shoulder: Pt = { x: 200, y: 215 + rig.bodyY + rig.shoulderY };
  const neckY = 178 + rig.bodyY;
  const headY = rig.bodyY;

  const armL = limbPath(shoulder, rig.armL, 85, 80);
  const armR = limbPath(shoulder, rig.armR, 85, 80);
  const legL = limbPath(hip, rig.legL, 95, 95);
  const legR = limbPath(hip, rig.legR, 95, 95);
  // Prop goes in the hand on the facing side.
  const hand = facing === "right" ? armR.end : armL.end;

  const behindHead = accessories.filter((a) => a === "tie");
  const onHead = accessories.filter((a) => a !== "tie");

  return (
    <svg
      viewBox="-50 -100 500 700"
      width={(height * 5) / 7}
      height={height}
      style={{ overflow: "visible", ...style }}
    >
      {/* ground shadow */}
      <ellipse cx={200} cy={566} rx={90} ry={12} fill={INK} opacity={0.12} />
      <path d={legL.d} fill="none" {...ink} />
      <path d={legR.d} fill="none" {...ink} />
      <g transform={`rotate(${rig.lean} ${hip.x} ${hip.y})`}>
        <path d={`M200 ${neckY} L${hip.x} ${hip.y}`} fill="none" {...ink} />
        {behindHead.map((a) => (
          <g key={a} transform={`translate(0 ${rig.bodyY})`}>
            <AccessoryArt kind={a} />
          </g>
        ))}
        <path d={armL.d} fill="none" {...ink} />
        <path d={armR.d} fill="none" {...ink} />
        {heldProp ? (
          <g transform={`translate(${hand.x} ${hand.y})`}>
            <HeldArt kind={heldProp} signText={signText} frame={frame} />
          </g>
        ) : null}
        <g transform={`translate(0 ${headY}) rotate(${rig.headTilt} 200 ${178})`}>
          <path d="M200 166 L200 182" {...ink} />
          <circle cx={200} cy={120} r={58} fill="#fff" {...ink} />
          <g transform={facing === "left" ? "translate(400 0) scale(-1 1)" : undefined}>
            <Face expression={expression} frame={frame} />
            {onHead.map((a) => (
              <AccessoryArt key={a} kind={a} />
            ))}
          </g>
          {effects.map((e) => (
            <EffectArt key={e} kind={e} frame={frame} />
          ))}
        </g>
      </g>
    </svg>
  );
};
