import React from "react";
import { useSvgId } from "./rig";
import { INK } from "./types";

export type MouthProps = {
  x?: number;
  y: number;
  /** Half width. */
  w: number;
  /** Bottom lip depth below the corners (bigger = more open). */
  depth: number;
  /** Top lip offset (positive = smiling top lip). */
  top?: number;
  /** Corner height offset (positive = drooping corners). */
  corner?: number;
  tilt?: number;
  teeth?: boolean;
  tongue?: boolean;
  bottomTeeth?: boolean;
};

/** Open cartoon mouth: black interior, optional teeth and tongue. */
export const Mouth: React.FC<MouthProps> = ({
  x = 0,
  y,
  w,
  depth,
  top = 6,
  corner = 0,
  tilt = 0,
  teeth = false,
  tongue = false,
  bottomTeeth = false,
}) => {
  const clip = useSvgId("mouth");
  const c = corner;
  const open = Math.max(1, depth - top);
  const band = Math.min(15, Math.max(7, open * 0.36));
  const d = `M${-w} ${c} Q0 ${2 * top - c} ${w} ${c} Q0 ${2 * depth - c} ${-w} ${c} Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(1.18)`}>
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill="#1b1b1b" />
      <g clipPath={`url(#${clip})`}>
        {tongue ? (
          <ellipse cx={w * 0.12} cy={depth - open * 0.12} rx={w * 0.55} ry={Math.max(5, open * 0.36)} fill="#ff6b6b" />
        ) : null}
        {teeth ? (
          <path
            d={`M${-w - 2} ${c - 80} L${w + 2} ${c - 80} L${w + 2} ${c} Q0 ${2 * (top + band) - c} ${-w - 2} ${c} Z`}
            fill="#ffffff"
          />
        ) : null}
        {bottomTeeth ? (
          <path
            d={`M${-w - 2} ${c} Q0 ${2 * (depth - band) - c} ${w + 2} ${c} L${w + 2} ${c + 80} L${-w - 2} ${c + 80} Z`}
            fill="#ffffff"
          />
        ) : null}
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
};
