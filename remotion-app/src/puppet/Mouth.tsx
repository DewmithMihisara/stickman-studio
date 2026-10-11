import React from "react";
import { useSvgId } from "./rig";
import { INK } from "./types";

export type MouthProps = {
  x?: number;
  y: number;
  /** Half width. */
  w: number;
  /** Bottom edge control point (bigger = more open). */
  depth: number;
  /** Top edge control point (positive = smiling top lip). */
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
  const d = `M${-w} ${corner} Q0 ${top} ${w} ${corner} Q0 ${depth} ${-w} ${corner} Z`;
  const innerTop = (corner + top) / 2;
  const innerBottom = (corner + depth) / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill="#1b1b1b" />
      <g clipPath={`url(#${clip})`}>
        {tongue ? (
          <ellipse cx={w * 0.1} cy={innerBottom + 2} rx={w * 0.55} ry={Math.max(6, (depth - top) * 0.32)} fill="#ff6b6b" />
        ) : null}
        {teeth ? (
          <path
            d={`M${-w - 2} ${corner - 40} L${w + 2} ${corner - 40} L${w + 2} ${corner + 1} Q0 ${innerTop + 13} ${-w - 2} ${corner + 1} Z`}
            fill="#ffffff"
          />
        ) : null}
        {bottomTeeth ? <rect x={-w} y={innerBottom + 2} width={w * 2} height={30} fill="#ffffff" /> : null}
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
};
