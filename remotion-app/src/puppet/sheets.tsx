import React from "react";
import { AbsoluteFill } from "remotion";
import { CAST } from "./cast";
import { Puppet } from "./Puppet";
import { ACTIONS, CastMember, EXPRESSIONS, INK } from "./types";

const Paper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      backgroundColor: "#f6f1e4",
      backgroundImage:
        "linear-gradient(rgba(0,0,0,0.07) 2px, transparent 2px), linear-gradient(90deg, rgba(0,0,0,0.07) 2px, transparent 2px)",
      backgroundSize: "270px 270px",
      display: "flex",
      flexDirection: "row",
      flexWrap: "wrap",
      alignContent: "flex-start",
    }}
  >
    {children}
  </AbsoluteFill>
);

const Cell: React.FC<{ w: number; h: number; label: string; children: React.ReactNode }> = ({ w, h, label, children }) => (
  <div style={{ width: w, height: h, position: "relative", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
    {children}
    <div
      style={{
        position: "absolute",
        top: 10,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: "Arial Black, sans-serif",
        fontSize: 26,
        color: INK,
      }}
    >
      {label}
    </div>
  </div>
);

export const ExpressionSheet: React.FC<{ castId: string; mouthOpen: number }> = ({ castId, mouthOpen }) => {
  const cast: CastMember = CAST[castId];
  return (
    <Paper>
      {EXPRESSIONS.map((e, i) => (
        <Cell key={e} w={360} h={384} label={e}>
          <Puppet cast={cast} expression={e} action="idle" frame={20} height={340} mouthOpen={mouthOpen} blinkSeed={i} />
        </Cell>
      ))}
    </Paper>
  );
};

export const ActionSheet: React.FC<{ castId: string; page: number }> = ({ castId, page }) => {
  const cast: CastMember = CAST[castId];
  const list = ACTIONS.slice(page * 9, page * 9 + 9);
  return (
    <Paper>
      {list.map((a, i) => (
        <Cell key={a} w={360} h={640} label={a}>
          <Puppet cast={cast} action={a} expression="happy" height={560} blinkSeed={i} />
        </Cell>
      ))}
    </Paper>
  );
};

const CAST_POSES = [
  ["point", "smug"],
  ["talk", "happy"],
  ["thumbsUp", "neutral"],
  ["crossArms", "angry"],
  ["present", "smug"],
  ["wave", "happy"],
  ["shrug", "tired"],
] as const;

export const CastSheet: React.FC = () => (
  <Paper>
    {Object.values(CAST).map((c, i) => (
      <Cell key={c.id} w={360} h={640} label={c.name}>
        <Puppet
          cast={c}
          action={CAST_POSES[i % CAST_POSES.length][0]}
          expression={CAST_POSES[i % CAST_POSES.length][1]}
          height={540}
          blinkSeed={i}
        />
      </Cell>
    ))}
  </Paper>
);
