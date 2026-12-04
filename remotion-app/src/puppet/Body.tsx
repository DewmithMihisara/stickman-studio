import React from "react";
import { Pt, softLimb } from "./rig";
import { INK, ShoeKind } from "./types";

/** Inked tube with a soft bend at the joint. */
export const Tube: React.FC<{ pts: Pt[]; width: number; color: string; outline?: number }> = ({
  pts,
  width,
  color,
  outline = 6,
}) => {
  const d = softLimb(pts);
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + outline * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

const SHOE_FILL = { dress: "#141414", brown: "#6b4a2f" };

export const Shoe: React.FC<{ at: Pt; tilt: number; dir: 1 | -1; kind?: ShoeKind; color?: string }> = ({
  at,
  tilt,
  dir,
  kind = "dress",
  color = "#2f5aa8",
}) => (
  <g transform={`translate(${at.x} ${at.y}) rotate(${tilt}) scale(${dir * 1.35} 1.35)`}>
    {kind === "sneaker" ? (
      <g>
        <path d="M-16 -8 Q-18 6 -8 6 L32 6 Q40 4 36 -4 Q28 -14 6 -14 Z" fill={color} stroke={INK} strokeWidth={4} />
        <path d="M-18 4 L38 4 Q40 12 32 12 L-10 12 Q-18 12 -18 4 Z" fill="#ffffff" stroke={INK} strokeWidth={4} />
        <path d="M4 -12 l6 8 M12 -12 l6 8" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
      </g>
    ) : (
      <g>
        <path d="M-16 -8 Q-18 8 -6 10 L30 10 Q38 10 36 0 Q30 -12 8 -12 Z" fill={SHOE_FILL[kind]} stroke={INK} strokeWidth={4} />
        <path d="M2 -6 Q16 -8 26 -2" fill="none" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={3} strokeLinecap="round" />
      </g>
    )}
  </g>
);

export const SuitTorso: React.FC<{ top: number; hip: number; sw: number; jacket: string; tie: string }> = ({
  top,
  hip,
  sw,
  jacket,
  tie,
}) => {
  const hem = hip + 34;
  return (
    <g>
      <path
        d={`M${-sw} ${top + 6} Q0 ${top - 10} ${sw} ${top + 6} L${sw - 6} ${hem} Q0 ${hem + 8} ${-sw + 6} ${hem} Z`}
        fill={jacket}
        stroke={INK}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d={`M-30 ${top - 4} L0 ${top + 78} L30 ${top - 4} Z`} fill="#ffffff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path
        d={`M-6 ${top + 6} L6 ${top + 6} L9 ${top + 52} L0 ${top + 66} L-9 ${top + 52} Z`}
        fill={tie}
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M-32 ${top - 4} L-4 ${top + 92} M32 ${top - 4} L4 ${top + 92}`}
        stroke={INK}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={`M-44 ${top + 4} L-16 ${top + 70} M44 ${top + 4} L16 ${top + 70}`}
        stroke="#4b525d"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={0} cy={top + 104} r={4.5} fill="#11141a" stroke="#5b6370" strokeWidth={1.5} />
      <circle cx={0} cy={top + 128} r={4.5} fill="#11141a" stroke="#5b6370" strokeWidth={1.5} />
      <path d={`M${sw - 22} ${top + 104} l16 0`} stroke="#4b525d" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

