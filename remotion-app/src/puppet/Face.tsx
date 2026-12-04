import React from "react";
import { Mouth } from "./Mouth";
import { Expression, INK } from "./types";

const line = {
  fill: "none",
  stroke: INK,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const Brow: React.FC<{ d: string; w?: number }> = ({ d, w = 11 }) => <path d={d} {...line} strokeWidth={w} />;

const Dot: React.FC<{ x: number; y: number; rx?: number; ry?: number; blink: number }> = ({
  x,
  y,
  rx = 10,
  ry = 15,
  blink,
}) => <ellipse cx={x} cy={y} rx={rx} ry={Math.max(1.5, ry * (1 - blink))} fill={INK} />;

const BigEye: React.FC<{ x: number; y: number; r?: number; px?: number; py?: number; pr?: number }> = ({
  x,
  y,
  r = 21,
  px = 0,
  py = 0,
  pr = 7,
}) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth={5} />
    <circle cx={x + px} cy={y + py} r={pr} fill={INK} />
  </g>
);

const Lid: React.FC<{ x: number; y: number; w?: number; tilt?: number }> = ({ x, y, w = 15, tilt = 0 }) => (
  <path d={`M${x - w} ${y + tilt} L${x + w} ${y - tilt}`} {...line} strokeWidth={7} />
);

const Sweat: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 -14 Q10 0 0 8 Q-10 0 0 -14 Z"
    fill="#7cc8ff"
    stroke={INK}
    strokeWidth={3.5}
  />
);

export type FaceProps = {
  expression: Expression;
  /** 0..1 how open the mouth is while talking. */
  open?: number;
  /** 0..1 eyelid closure. */
  blink?: number;
};

/** Faces are drawn in head space: centre (0,0), radius 95. */
export const Face: React.FC<FaceProps> = ({ expression, open = 0, blink = 0 }) => {
  const talk = Math.max(0, Math.min(1, open));
  const talking = talk > 0.08;
  const eye = { blink };

  switch (expression) {
    case "neutral":
      return (
        <g>
          <Brow d="M-50 -40 Q-33 -48 -16 -41" />
          <Brow d="M16 -41 Q33 -48 50 -40" />
          <Dot x={-32} y={-8} {...eye} />
          <Dot x={32} y={-8} {...eye} />
          {talking ? (
            <Mouth y={34} w={20 + talk * 6} top={2} depth={5 + talk * 18} tongue={talk > 0.4} teeth />
          ) : (
            <path d="M-22 34 Q0 46 22 34" {...line} strokeWidth={7} />
          )}
        </g>
      );
    case "happy":
      return (
        <g>
          <Brow d="M-52 -46 Q-34 -60 -16 -48" />
          <Brow d="M16 -48 Q34 -60 52 -46" />
          <Dot x={-32} y={-10} {...eye} />
          <Dot x={32} y={-10} {...eye} />
          <Mouth y={22} w={50} top={6} depth={38 + talk * 8} teeth tongue />
          <path d="M-54 24 Q-50 34 -42 36" {...line} strokeWidth={4} />
          <path d="M54 24 Q50 34 42 36" {...line} strokeWidth={4} />
        </g>
      );
    case "smug":
      return (
        <g>
          <Brow d="M-58 -30 Q-38 -40 -12 -31" w={10} />
          <Brow d="M12 -44 Q36 -66 60 -46" w={10} />
          <path d="M8 -44 Q2 -52 4 -60" {...line} strokeWidth={4} />
          <Dot x={-32} y={-6} rx={8} ry={8} {...eye} />
          <Dot x={34} y={-8} rx={8} ry={9} {...eye} />
          <Lid x={-32} y={-13} w={16} tilt={-1} />
          <Lid x={34} y={-15} w={15} tilt={1} />
          <Mouth x={4} y={26} w={44} top={-2} depth={24 + talk * 10} tilt={-10} teeth bottomTeeth={talk < 0.3} tongue={talk > 0.3} />
          <path d="M52 8 Q62 18 56 30" {...line} strokeWidth={4} />
          <path d="M-14 66 Q2 72 18 66" {...line} strokeWidth={4} opacity={0.6} />
        </g>
      );
    case "shocked":
      return (
        <g>
          <Brow d="M-52 -56 Q-34 -70 -14 -60" />
          <Brow d="M14 -60 Q34 -70 52 -56" />
          <BigEye x={-32} y={-14} />
          <BigEye x={32} y={-14} />
          <path d="M-62 -36 l-8 -6 M-64 -16 l-10 0 M62 -36 l8 -6 M64 -16 l10 0" {...line} strokeWidth={3.5} />
          <Mouth y={38} w={20 + talk * 4} top={-12} depth={24 + talk * 6} tongue />
        </g>
      );
    case "panic":
      return (
        <g>
          <Brow d="M-54 -44 Q-36 -52 -14 -62" />
          <Brow d="M14 -62 Q36 -52 54 -44" />
          <BigEye x={-32} y={-12} r={20} px={6} py={2} pr={6} />
          <BigEye x={32} y={-12} r={20} px={6} py={2} pr={6} />
          <Mouth y={38} w={32} top={-6} corner={8} depth={24 + talk * 8} teeth tongue />
          <Sweat x={-80} y={-50} />
          <Sweat x={-92} y={-14} s={0.8} />
          <Sweat x={84} y={-58} s={0.9} />
        </g>
      );
    case "thinking":
      return (
        <g>
          <Brow d="M-54 -32 L-14 -36" />
          <Brow d="M14 -48 Q36 -66 56 -50" />
          <Dot x={-26} y={-14} {...eye} />
          <Dot x={38} y={-14} {...eye} />
          {talking ? (
            <Mouth x={8} y={38} w={16} top={1} depth={4 + talk * 12} tilt={-6} />
          ) : (
            <path d="M-8 40 Q8 32 28 40" {...line} strokeWidth={7} />
          )}
        </g>
      );
    case "angry":
      return (
        <g>
          <Brow d="M-58 -52 L-12 -30" w={12} />
          <Brow d="M58 -52 L12 -30" w={12} />
          <Dot x={-30} y={-10} rx={8} ry={9} {...eye} />
          <Dot x={30} y={-10} rx={8} ry={9} {...eye} />
          <path d="M-8 -50 l-4 -10 M0 -52 l0 -11 M8 -50 l4 -10" {...line} strokeWidth={3.5} opacity={0.7} />
          {talking ? (
            <Mouth y={42} w={30} top={-8} corner={10} depth={10 + talk * 12} teeth bottomTeeth={talk > 0.5} tongue />
          ) : (
            <path d="M-28 48 Q0 30 28 48" {...line} strokeWidth={8} />
          )}
        </g>
      );
    case "sad":
      return (
        <g>
          <Brow d="M-50 -38 Q-32 -46 -14 -56" />
          <Brow d="M14 -56 Q32 -46 50 -38" />
          <Dot x={-30} y={-8} {...eye} />
          <Dot x={30} y={-8} {...eye} />
          <path d="M-34 8 Q-40 22 -34 30 Q-28 22 -34 8 Z" fill="#7cc8ff" stroke={INK} strokeWidth={3} />
          {talking ? (
            <Mouth y={44} w={20} top={-6} corner={8} depth={4 + talk * 10} />
          ) : (
            <path d="M-22 50 Q0 34 22 50" {...line} strokeWidth={7} />
          )}
        </g>
      );
    case "laughing":
      return (
        <g>
          <Brow d="M-52 -50 Q-34 -64 -16 -52" />
          <Brow d="M16 -52 Q34 -64 52 -50" />
          <path d="M-46 -6 Q-32 -24 -18 -6" {...line} strokeWidth={8} />
          <path d="M18 -6 Q32 -24 46 -6" {...line} strokeWidth={8} />
          <Mouth y={20} w={48} top={6} depth={44 + talk * 4} teeth tongue />
        </g>
      );
    case "confused":
      return (
        <g>
          <Brow d="M-52 -50 Q-34 -62 -14 -50" />
          <Brow d="M14 -34 L52 -40" />
          <Dot x={-32} y={-12} rx={9} ry={13} {...eye} />
          <Dot x={32} y={-8} rx={7} ry={8} {...eye} />
          {talking ? (
            <Mouth x={4} y={40} w={18} top={-2} corner={4} depth={4 + talk * 10} tilt={8} />
          ) : (
            <path d="M-24 42 Q-12 34 0 42 Q12 50 24 40" {...line} strokeWidth={7} />
          )}
        </g>
      );
    case "determined":
      return (
        <g>
          <Brow d="M-56 -46 L-14 -34" w={11} />
          <Brow d="M56 -46 L14 -34" w={11} />
          <Dot x={-30} y={-12} rx={8} ry={8} {...eye} />
          <Dot x={30} y={-12} rx={8} ry={8} {...eye} />
          <Lid x={-30} y={-18} w={14} tilt={2} />
          <Lid x={30} y={-18} w={14} tilt={-2} />
          <Mouth y={34} w={32} top={2} corner={-2} depth={14 + talk * 8} teeth bottomTeeth />
        </g>
      );
    case "tired":
      return (
        <g>
          <Brow d="M-54 -30 Q-36 -40 -14 -36" w={9} />
          <Brow d="M14 -36 Q36 -40 54 -30" w={9} />
          <path d="M-46 -4 Q-30 8 -14 -4 Z" fill={INK} />
          <path d="M14 -4 Q30 8 46 -4 Z" fill={INK} />
          <path d="M-50 -6 Q-30 -14 -10 -6 M10 -6 Q30 -14 50 -6" {...line} strokeWidth={7} />
          <path d="M-52 -4 l-7 3 M52 -4 l7 3" {...line} strokeWidth={3.5} />
          {talking ? (
            <Mouth y={40} w={12 + talk * 6} top={-4} depth={8 + talk * 12} />
          ) : (
            <ellipse cx={0} cy={44} rx={8} ry={10} fill="#1b1b1b" stroke={INK} strokeWidth={5} />
          )}
        </g>
      );
    case "deadpan":
      return (
        <g>
          <Brow d="M-50 -34 L-14 -34" />
          <Brow d="M14 -34 L50 -34" />
          <Dot x={-30} y={-6} rx={8} ry={7} {...eye} />
          <Dot x={30} y={-6} rx={8} ry={7} {...eye} />
          <Lid x={-30} y={-11} w={16} />
          <Lid x={30} y={-11} w={16} />
          {talking ? (
            <Mouth y={38} w={18} top={0} depth={2 + talk * 7} />
          ) : (
            <path d="M-20 40 L20 40" {...line} strokeWidth={7} />
          )}
        </g>
      );
  }
};
