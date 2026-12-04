import React from "react";
import { SuitTorso } from "./Body";
import { INK, Outfit } from "./types";

type TorsoProps = { outfit: Outfit; top: number; hip: number; sw: number };

const ink = { stroke: INK, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
};

const Shell: React.FC<{ top: number; sw: number; hem: number; fill: string }> = ({ top, sw, hem, fill }) => (
  <path
    d={`M${-sw} ${top + 8} Q0 ${top - 10} ${sw} ${top + 8} L${sw - 4} ${hem} Q0 ${hem + 6} ${-sw + 4} ${hem} Z`}
    fill={fill}
    strokeWidth={6}
    {...ink}
  />
);

const Rib: React.FC<{ y: number; sw: number; fill: string }> = ({ y, sw, fill }) => (
  <path d={`M${-sw + 4} ${y} L${sw - 4} ${y} L${sw - 4} ${y + 14} Q0 ${y + 20} ${-sw + 4} ${y + 14} Z`} fill={fill} strokeWidth={5} {...ink} />
);

const Hoodie: React.FC<TorsoProps> = ({ outfit, top, hip, sw }) => {
  const dark = shade(outfit.color, 0.78);
  const hem = hip + 22;
  return (
    <g>
      <Shell top={top} sw={sw} hem={hem} fill={outfit.color} />
      <path d={`M-60 ${top + 12} Q0 ${top - 34} 60 ${top + 12} Q0 ${top + 34} -60 ${top + 12} Z`} fill={dark} strokeWidth={5} {...ink} />
      <path d={`M-14 ${top + 18} L-17 ${top + 76} M14 ${top + 18} L17 ${top + 76}`} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
      <path d={`M-44 ${hip - 44} L44 ${hip - 44} L56 ${hip + 2} L-56 ${hip + 2} Z`} fill={outfit.color} strokeWidth={5} {...ink} />
      <path d={`M-34 ${hip - 38} Q-40 ${hip - 18} -48 ${hip} M34 ${hip - 38} Q40 ${hip - 18} 48 ${hip}`} fill="none" stroke={dark} strokeWidth={4} />
      <Rib y={hem - 14} sw={sw} fill={dark} />
    </g>
  );
};

const Turtleneck: React.FC<TorsoProps> = ({ outfit, top, hip, sw }) => {
  const hem = hip + 20;
  const light = shade(outfit.color, 1.9);
  return (
    <g>
      <Shell top={top} sw={sw} hem={hem} fill={outfit.color} />
      <rect x={-30} y={top - 14} width={60} height={30} rx={10} fill={outfit.color} strokeWidth={5} {...ink} />
      <path d={`M-22 ${top - 4} L22 ${top - 4} M-22 ${top + 5} L22 ${top + 5}`} stroke={light} strokeWidth={3} />
      <path d={`M-40 ${top + 60} Q-30 ${top + 80} -36 ${top + 100} M38 ${top + 90} Q30 ${top + 110} 36 ${top + 128}`} fill="none" stroke={light} strokeWidth={3} />
    </g>
  );
};

const Sweater: React.FC<TorsoProps> = ({ outfit, top, hip, sw }) => {
  const hem = hip + 22;
  const dark = shade(outfit.color, 0.75);
  return (
    <g>
      <Shell top={top} sw={sw} hem={hem} fill={outfit.color} />
      <path d={`M-30 ${top - 2} L0 ${top + 62} L30 ${top - 2} Z`} fill="#ffffff" strokeWidth={4} {...ink} />
      <path d={`M-34 ${top} L0 ${top + 70} L34 ${top}`} fill="none" stroke={dark} strokeWidth={8} />
      <path d={`M-30 ${top - 4} L-6 ${top + 20} L-26 ${top + 26} Z M30 ${top - 4} L6 ${top + 20} L26 ${top + 26} Z`} fill="#ffffff" strokeWidth={4} {...ink} />
      <Rib y={hem - 14} sw={sw} fill={dark} />
    </g>
  );
};

const Apron: React.FC<TorsoProps> = ({ outfit, top, hip, sw }) => {
  const hem = hip + 18;
  const apron = outfit.accent ?? "#2f7a4a";
  return (
    <g>
      <Shell top={top} sw={sw} hem={hem} fill={outfit.color} />
      <path d={`M-24 ${top - 2} Q0 ${top + 18} 24 ${top - 2}`} fill="none" strokeWidth={4} {...ink} />
      <path d={`M-40 ${top + 44} L-30 ${top + 2} M40 ${top + 44} L30 ${top + 2}`} stroke={apron} strokeWidth={9} strokeLinecap="round" />
      <path d={`M-46 ${top + 42} L46 ${top + 42} L56 ${hip + 64} Q0 ${hip + 70} -56 ${hip + 64} Z`} fill={apron} strokeWidth={5} {...ink} />
      <rect x={14} y={top + 54} width={26} height={14} rx={3} fill="#ffffff" strokeWidth={3} {...ink} />
      <path d={`M-40 ${hip - 6} L40 ${hip - 6} M0 ${hip - 6} L0 ${hip + 26}`} fill="none" stroke={shade(apron, 0.7)} strokeWidth={4} />
    </g>
  );
};

const Shirt: React.FC<TorsoProps> = ({ outfit, top, hip, sw }) => {
  const hem = hip + 26;
  const line = shade(outfit.color, 0.8);
  return (
    <g>
      <path
        d={`M${-sw} ${top + 8} Q0 ${top - 10} ${sw} ${top + 8} L${sw - 2} ${hem - 6} L20 ${hem + 4} L-10 ${hem - 2} L${-sw + 2} ${hem + 4} Z`}
        fill={outfit.color}
        strokeWidth={6}
        {...ink}
      />
      <path d={`M0 ${top + 14} L2 ${hem - 4}`} stroke={line} strokeWidth={4} />
      <g transform={`rotate(9 0 ${top + 20})`}>
        <path
          d={`M-7 ${top + 18} L7 ${top + 18} L10 ${top + 76} L0 ${top + 90} L-10 ${top + 76} Z`}
          fill={outfit.tie ?? "#2c3550"}
          strokeWidth={3}
          {...ink}
        />
      </g>
      <path d={`M-30 ${top - 4} L-4 ${top + 22} L-24 ${top + 30} Z M30 ${top - 4} L4 ${top + 22} L24 ${top + 30} Z`} fill={outfit.color} strokeWidth={4} {...ink} />
      <path d={`M-40 ${top + 90} q8 6 14 0 M34 ${top + 120} q-8 6 -14 0`} fill="none" stroke={line} strokeWidth={3} />
    </g>
  );
};

export const Torso: React.FC<TorsoProps> = (props) => {
  const { outfit } = props;
  switch (outfit.top) {
    case "hoodie":
      return <Hoodie {...props} />;
    case "turtleneck":
      return <Turtleneck {...props} />;
    case "sweater":
      return <Sweater {...props} />;
    case "apron":
      return <Apron {...props} />;
    case "shirt":
      return <Shirt {...props} />;
    default:
      return <SuitTorso top={props.top} hip={props.hip} sw={props.sw} jacket={outfit.color} tie={outfit.tie ?? "#111111"} />;
  }
};

/** Face-space glasses, drawn over the eyes. */
export const Glasses: React.FC = () => (
  <g fill="none" {...ink}>
    <circle cx={-32} cy={-8} r={22} fill="rgba(200,225,255,0.25)" strokeWidth={5} />
    <circle cx={32} cy={-8} r={22} fill="rgba(200,225,255,0.25)" strokeWidth={5} />
    <path d="M-10 -10 Q0 -16 10 -10 M-54 -12 L-80 -18 M54 -12 L80 -18" strokeWidth={5} />
  </g>
);

/** Head-space cap with the brim facing forward. */
export const Cap: React.FC<{ color: string }> = ({ color }) => (
  <g {...ink}>
    <path d="M-90 -28 Q-86 -98 0 -100 Q86 -98 90 -28 Q0 -44 -90 -28 Z" fill={color} strokeWidth={6} />
    <path d="M30 -36 Q96 -46 124 -26 Q96 -18 34 -24 Z" fill={shade(color, 0.8)} strokeWidth={6} />
    <circle cx={0} cy={-98} r={7} fill={shade(color, 0.8)} strokeWidth={4} />
  </g>
);
