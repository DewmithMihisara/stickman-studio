import React from "react";
import { DIM, useSvgId } from "./rig";
import { INK } from "./types";

/** Round head with the blue-grey crescent shade from the reference art. */
export const Head: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const shade = useSvgId("shade");
  const clip = useSvgId("headclip");
  const r = DIM.headR;
  return (
    <g>
      <defs>
        <radialGradient id={shade} cx="60%" cy="36%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#fbfcfd" />
          <stop offset="78%" stopColor="#e2e9f0" />
          <stop offset="100%" stopColor="#a9bccd" />
        </radialGradient>
        <clipPath id={clip}>
          <circle r={r} />
        </clipPath>
      </defs>
      <circle r={r} fill={`url(#${shade})`} />
      <g clipPath={`url(#${clip})`}>
        <path
          d={`M${-r} ${-r * 0.1} A${r} ${r} 0 0 0 ${r * 0.25} ${r}`}
          fill="none"
          stroke="#9fb3c6"
          strokeWidth={10}
          opacity={0.35}
        />
      </g>
      <circle r={r} fill="none" stroke={INK} strokeWidth={8} />
      {children}
    </g>
  );
};
