import React from "react";
import { Accessory, AccessoryArt, Effect, EffectArt, HeldArt, HeldProp } from "../components/Stickman";

// Legacy art uses a head at (200,120) r58; puppet head space is (0,0) r95.
const HEAD = `scale(${95 / 58}) translate(-200 -120)`;

export const HeadExtras: React.FC<{
  accessories: Accessory[];
  effects: Effect[];
  frame: number;
  mirrored: boolean;
}> = ({ accessories, effects, frame, mirrored }) => (
  <g>
    <g transform={HEAD}>
      {accessories
        .filter((a) => a !== "tie")
        .map((a) => (
          <AccessoryArt key={a} kind={a} />
        ))}
    </g>
    <g transform={mirrored ? "scale(-1 1)" : undefined}>
      <g transform={HEAD}>
        {effects.map((e) => (
          <EffectArt key={e} kind={e} frame={frame} />
        ))}
      </g>
    </g>
  </g>
);

export const HeldExtra: React.FC<{ kind: HeldProp; signText?: string; frame: number; mirrored: boolean }> = ({
  kind,
  signText,
  frame,
  mirrored,
}) => (
  <g transform={`${mirrored ? "scale(-1 1) " : ""}scale(1.5)`}>
    <HeldArt kind={kind} signText={signText} frame={frame} />
  </g>
);
