import React from "react";
import { HandShape, INK } from "./types";

const GLOVE = "#141414";
const SHINE = "#4a505a";

const Finger: React.FC<{ x1: number; y1: number; x2: number; y2: number; w?: number }> = ({ x1, y1, x2, y2, w = 11 }) => (
  <g>
    <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={INK} strokeWidth={w + 4} strokeLinecap="round" />
    <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={GLOVE} strokeWidth={w} strokeLinecap="round" />
  </g>
);

const Palm: React.FC<{ h?: number }> = ({ h = 36 }) => (
  <g>
    <rect x={-18} y={4} width={36} height={h} rx={16} fill={GLOVE} stroke={INK} strokeWidth={4} />
    <path d={`M-9 ${12} Q-12 ${h * 0.6} -6 ${h - 2}`} fill="none" stroke={SHINE} strokeWidth={3} strokeLinecap="round" />
  </g>
);

const Knuckles: React.FC<{ y: number }> = ({ y }) => (
  <path
    d={`M-12 ${y} q4 4 8 0 M-4 ${y + 1} q4 4 8 0 M4 ${y} q4 4 8 0`}
    fill="none"
    stroke={SHINE}
    strokeWidth={2.5}
    strokeLinecap="round"
  />
);

/** Black cartoon glove. Wrist at origin, fingers along +y. */
export const Hand: React.FC<{ shape: HandShape; cuff?: boolean }> = ({ shape, cuff = false }) => {
  let body: React.ReactNode;
  switch (shape) {
    case "open":
      body = (
        <g>
          <Finger x1={-12} y1={34} x2={-20} y2={60} w={10} />
          <Finger x1={-4} y1={38} x2={-6} y2={68} w={10} />
          <Finger x1={5} y1={38} x2={8} y2={68} w={10} />
          <Finger x1={13} y1={34} x2={20} y2={58} w={10} />
          <Finger x1={16} y1={14} x2={32} y2={30} w={11} />
          <Palm />
        </g>
      );
      break;
    case "point":
      body = (
        <g>
          <Finger x1={4} y1={30} x2={6} y2={74} w={11} />
          <Palm h={38} />
          <Finger x1={-16} y1={22} x2={-6} y2={36} w={10} />
          <Knuckles y={30} />
        </g>
      );
      break;
    case "thumbUp":
      body = (
        <g>
          <Palm h={38} />
          <Finger x1={-14} y1={14} x2={-36} y2={8} w={12} />
          <Knuckles y={34} />
        </g>
      );
      break;
    case "fist":
      body = (
        <g>
          <Palm h={36} />
          <Finger x1={-15} y1={18} x2={-6} y2={30} w={10} />
          <Knuckles y={32} />
        </g>
      );
      break;
    default:
      body = (
        <g>
          <Finger x1={-8} y1={34} x2={-10} y2={52} w={10} />
          <Finger x1={4} y1={36} x2={6} y2={54} w={10} />
          <Palm h={34} />
          <Finger x1={15} y1={14} x2={24} y2={32} w={10} />
        </g>
      );
  }
  return (
    <g>
      {body}
      {cuff ? <rect x={-20} y={-8} width={40} height={14} rx={6} fill="#ffffff" stroke={INK} strokeWidth={4} /> : null}
    </g>
  );
};
