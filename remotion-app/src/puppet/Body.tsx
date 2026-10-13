import React from "react";
import { Pt } from "./rig";
import { INK } from "./types";

/** Limb drawn as an inked tube (outline stroke under a fill stroke). */
export const Tube: React.FC<{ pts: Pt[]; width: number; color: string; outline?: number }> = ({
  pts,
  width,
  color,
  outline = 6,
}) => {
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + outline * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

/** Plain stick limb for the tank-top cast. */
export const Stick: React.FC<{ pts: Pt[] }> = ({ pts }) => (
  <path
    d={pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")}
    fill="none"
    stroke={INK}
    strokeWidth={12}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

export const Shoe: React.FC<{ at: Pt; tilt: number; dir: 1 | -1 }> = ({ at, tilt, dir }) => (
  <g transform={`translate(${at.x} ${at.y}) rotate(${tilt}) scale(${dir} 1)`}>
    <path d="M-16 -8 Q-18 8 -6 10 L30 10 Q38 10 36 0 Q30 -12 8 -12 Z" fill="#141414" stroke={INK} strokeWidth={4} />
    <path d="M2 -6 Q16 -8 26 -2" fill="none" stroke="#4a505a" strokeWidth={3} strokeLinecap="round" />
  </g>
);

export const SuitTorso: React.FC<{ top: number; hip: number; sw: number; jacket: string; tie: string }> = ({
  top,
  hip,
  sw,
  jacket,
  tie,
}) => {
  const hem = hip + 28;
  return (
    <g>
      <path
        d={`M${-sw} ${top + 6} Q0 ${top - 10} ${sw} ${top + 6} L${sw - 6} ${hem} Q0 ${hem + 8} ${-sw + 6} ${hem} Z`}
        fill={jacket}
        stroke={INK}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d={`M-22 ${top - 2} L0 ${top + 70} L22 ${top - 2} Z`} fill="#ffffff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path
        d={`M-6 ${top + 6} L6 ${top + 6} L9 ${top + 52} L0 ${top + 66} L-9 ${top + 52} Z`}
        fill={tie}
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M-24 ${top - 2} L-4 ${top + 84} M24 ${top - 2} L4 ${top + 84}`}
        stroke={INK}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d={`M-30 ${top + 4} L-12 ${top + 60} M30 ${top + 4} L12 ${top + 60}`}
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

export const TankTorso: React.FC<{ top: number; hip: number; sw: number; shirt: string; stripe: string }> = ({
  top,
  hip,
  sw,
  shirt,
  stripe,
}) => {
  const bottom = hip + 8;
  return (
    <g>
      <path
        d={`M${-sw + 4} ${top} L${sw - 4} ${top} L${sw + 2} ${bottom} L${-sw - 2} ${bottom} Z`}
        fill={shirt}
        stroke={INK}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <path d={`M${sw - 16} ${top + 4} L${sw - 10} ${bottom - 4}`} stroke={stripe} strokeWidth={10} strokeLinecap="round" />
      <path d={`M-12 ${top} Q0 ${top + 16} 12 ${top}`} fill="none" stroke={INK} strokeWidth={4} />
    </g>
  );
};
