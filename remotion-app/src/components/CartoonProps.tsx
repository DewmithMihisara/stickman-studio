import React from "react";
import { Img, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { INK } from "./Stickman";

export { POP_KINDS } from "../lib/vocab";
export type { PopKind } from "../lib/vocab";
import { PopKind } from "../lib/vocab";

const ink = {
  stroke: INK,
  strokeWidth: 5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
const FONT = "Montserrat, Arial Black, sans-serif";

const Glyph: React.FC<{ text: string; fill: string; size: number; y?: number }> = ({
  text,
  fill,
  size,
  y = 0,
}) => (
  <text
    x={0}
    y={y}
    textAnchor="middle"
    dominantBaseline="central"
    fontSize={size}
    fontWeight={900}
    fontFamily={FONT}
    fill={fill}
    stroke={INK}
    strokeWidth={5}
    paintOrder="stroke"
    strokeLinejoin="round"
  >
    {text}
  </text>
);

// All art is drawn centred on (0,0) within roughly a 120x120 box.
const Art: React.FC<{ kind: PopKind; frame: number }> = ({ kind, frame }) => {
  switch (kind) {
    case "coin":
      return (
        <g transform={`scale(${Math.cos(frame / 5) * 0.3 + 0.7} 1)`}>
          <circle r={50} fill="#ffd23f" {...ink} />
          <circle r={36} fill="none" {...ink} strokeWidth={3} />
          <Glyph text="$" fill={INK} size={48} y={2} />
        </g>
      );
    case "moneyStack":
      return (
        <g>
          {[2, 1, 0].map((i) => (
            <g key={i} transform={`translate(${i * 6 - 6} ${i * -16 + 14}) rotate(${i * 4 - 4})`}>
              <rect x={-55} y={-26} width={110} height={52} rx={5} fill="#8bd17c" {...ink} />
              <circle r={14} fill="#d8f3c8" {...ink} strokeWidth={3} />
            </g>
          ))}
          <Glyph text="$" fill={INK} size={22} y={-18} />
        </g>
      );
    case "clock": {
      const a = frame * 12;
      return (
        <g>
          <circle r={52} fill="#fff" {...ink} />
          {[0, 90, 180, 270].map((d) => (
            <path key={d} d="M0 -42 L0 -34" transform={`rotate(${d})`} {...ink} strokeWidth={4} />
          ))}
          <path d="M0 0 L0 -34" transform={`rotate(${a})`} {...ink} />
          <path d="M0 0 L0 -22" transform={`rotate(${a / 12})`} {...ink} strokeWidth={6} />
          <circle r={5} fill={INK} />
        </g>
      );
    }
    case "chartUp":
    case "chartDown": {
      const up = kind === "chartUp";
      const color = up ? "#2a9d8f" : "#e63946";
      const pts = up
        ? "-40,30 -15,5 5,18 38,-30"
        : "-40,-30 -15,-5 5,-18 38,28";
      return (
        <g>
          <rect x={-60} y={-55} width={120} height={110} rx={10} fill="#fff" {...ink} />
          <polyline points={pts} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <path
            d={up ? "M24 -32 L42 -34 L40 -16" : "M24 30 L42 32 L40 14"}
            fill="none"
            stroke={color}
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M-46 -42 L-46 42 L48 42" fill="none" {...ink} strokeWidth={4} />
        </g>
      );
    }
    case "lightning":
      return (
        <path
          d="M12 -60 L-30 6 L-2 6 L-14 60 L32 -12 L4 -12 Z"
          fill="#ffd23f"
          {...ink}
        />
      );
    case "heart": {
      const beat = 1 + Math.max(0, Math.sin(frame / 3)) * 0.12;
      return (
        <path
          transform={`scale(${beat})`}
          d="M0 48 C-60 8 -50 -40 -22 -42 C-8 -43 0 -32 0 -22 C0 -32 8 -43 22 -42 C50 -40 60 8 0 48 Z"
          fill="#e63946"
          {...ink}
        />
      );
    }
    case "check":
      return (
        <g>
          <circle r={50} fill="#2a9d8f" {...ink} />
          <path d="M-22 2 L-6 18 L24 -16" fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "cross":
      return (
        <g>
          <circle r={50} fill="#e63946" {...ink} />
          <path d="M-18 -18 L18 18 M18 -18 L-18 18" stroke="#fff" strokeWidth={11} strokeLinecap="round" />
        </g>
      );
    case "exclaim":
      return (
        <g>
          <path
            d="M0 -62 L14 -30 L48 -40 L30 -10 L60 8 L26 16 L34 50 L6 30 L-14 60 L-18 26 L-54 34 L-32 6 L-60 -16 L-26 -20 L-34 -54 L-8 -32 Z"
            fill="#ffd23f"
            {...ink}
          />
          <Glyph text="!" fill="#e63946" size={60} y={0} />
        </g>
      );
    case "question":
      return <Glyph text="?" fill="#fff" size={130} />;
    case "trophy":
      return (
        <g>
          <path d="M-30 -48 L30 -48 L26 -6 Q0 20 -26 -6 Z" fill="#ffd23f" {...ink} />
          <path d="M-30 -38 Q-56 -36 -46 -14 Q-40 -4 -26 -8" fill="none" {...ink} />
          <path d="M30 -38 Q56 -36 46 -14 Q40 -4 26 -8" fill="none" {...ink} />
          <path d="M0 10 L0 30" {...ink} strokeWidth={8} />
          <rect x={-28} y={30} width={56} height={18} rx={3} fill="#8d5524" {...ink} />
        </g>
      );
    case "fire": {
      const f = Math.sin(frame / 2) * 4;
      return (
        <g>
          <path
            d={`M0 56 C-46 56 -50 14 -30 -8 C-26 8 -16 10 -14 2 C-18 -24 0 -40 ${4 + f} -64 C14 -36 40 -20 40 14 C40 40 26 56 0 56 Z`}
            fill="#ff7b00"
            {...ink}
          />
          <path d={`M0 52 C-20 52 -22 30 -10 16 C-6 26 2 24 ${2 + f} 6 C14 18 22 30 18 40 C14 50 8 52 0 52 Z`} fill="#ffd23f" />
        </g>
      );
    }
    case "bomb": {
      const spark = 0.7 + Math.abs(Math.sin(frame / 2)) * 0.6;
      return (
        <g>
          <path d="M20 -36 Q34 -62 54 -54" fill="none" {...ink} />
          <circle cx={0} cy={4} r={46} fill="#2b2d42" {...ink} />
          <rect x={6} y={-48} width={24} height={16} rx={3} transform="rotate(30 18 -40)" fill="#555" {...ink} strokeWidth={4} />
          <circle cx={-16} cy={-12} r={8} fill="#fff" opacity={0.6} />
          <path
            transform={`translate(56 -56) scale(${spark})`}
            d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z"
            fill="#ffd23f"
            {...ink}
            strokeWidth={3}
          />
        </g>
      );
    }
  }
};

export type PopPropProps = {
  kind: PopKind;
  /** Centre position in composition px. */
  x: number;
  y: number;
  size?: number;
  delay?: number;
  rotate?: number;
};

/** Springs in, then wiggles. Use inside a <Sequence>. */
export const PopProp: React.FC<PopPropProps> = ({
  kind,
  x,
  y,
  size = 220,
  delay = 0,
  rotate = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: frame - delay,
    fps,
    config: { damping: 9, stiffness: 220, mass: 0.7 },
  });
  const wiggle = Math.sin((frame + delay * 7) / 6) * 6;
  const float = Math.sin((frame + delay * 5) / 9) * 10;
  return (
    <svg
      viewBox="-80 -80 160 160"
      width={size}
      height={size}
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2 + float,
        overflow: "visible",
        transform: `scale(${pop}) rotate(${rotate + wiggle + (1 - pop) * -40}deg)`,
      }}
    >
      <Art kind={kind} frame={frame} />
    </svg>
  );
};

/** Generated sticker image with the same pop-in motion. */
export const ImagePop: React.FC<Omit<PopPropProps, "kind"> & { src: string }> = ({
  src,
  x,
  y,
  size = 420,
  delay = 0,
  rotate = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - delay, fps, config: { damping: 9, stiffness: 200, mass: 0.8 } });
  const wiggle = Math.sin((frame + delay * 7) / 8) * 3;
  const float = Math.sin((frame + delay * 5) / 11) * 12;
  return (
    <Img
      src={staticFile(src)}
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2 + float,
        width: size,
        height: size,
        objectFit: "contain",
        filter: "drop-shadow(0 10px 0 rgba(17,17,17,0.18))",
        transform: `scale(${pop}) rotate(${rotate + wiggle + (1 - pop) * -30}deg)`,
      }}
    />
  );
};
