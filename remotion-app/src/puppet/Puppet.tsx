import React from "react";
import { useCurrentFrame } from "remotion";
import { isProfile, poseAt } from "./actions";
import { Shoe, Stick, SuitTorso, TankTorso, Tube } from "./Body";
import { Face } from "./Face";
import { Hand } from "./Hand";
import { Head } from "./Head";
import { DIM, lerpPose, Pt, shoulderWidth, step } from "./rig";
import { ActionName, CastMember, Expression, INK } from "./types";

export type PuppetProps = {
  cast: CastMember;
  action?: ActionName;
  /** Action to blend from, with blend 0..1. */
  fromAction?: ActionName;
  blend?: number;
  /** Frame for the action clock (defaults to the current frame). */
  frame?: number;
  expression?: Expression;
  /** 0..1 lip-sync mouth opening. */
  mouthOpen?: number;
  facing?: "left" | "right";
  /** Rendered height in px; width is height * 460/680. */
  height?: number;
  /** Drawn at the right hand, in hand space. */
  holding?: React.ReactNode;
  /** Drawn in head space (centre 0,0, radius 95). */
  headFx?: React.ReactNode;
  blinkSeed?: number;
  style?: React.CSSProperties;
};

export const PUPPET_VIEWBOX = { x: -230, y: -640, w: 460, h: 680 };

const handTransform = (at: Pt, angle: number, side: 1 | -1) =>
  `translate(${at.x} ${at.y}) rotate(${-angle}) scale(${side} 1)`;

export const Puppet: React.FC<PuppetProps> = ({
  cast,
  action = "idle",
  fromAction,
  blend = 1,
  frame,
  expression = "neutral",
  mouthOpen = 0,
  facing = "right",
  height = 680,
  holding,
  headFx,
  blinkSeed = 0,
  style,
}) => {
  const current = useCurrentFrame();
  const f = frame ?? current;
  const { outfit } = cast;
  const suit = outfit.kind === "suit";
  const sw = shoulderWidth(outfit);

  let pose = poseAt(action, f, sw);
  if (fromAction && fromAction !== action && blend < 1) pose = lerpPose(poseAt(fromAction, f, sw), pose, blend);

  const cycle = (f + blinkSeed * 37) % 110;
  const blink = cycle < 3 ? 1 : cycle < 5 ? 0.5 : 0;

  const hip: Pt = { x: pose.bodyX, y: DIM.hipY + pose.bodyY };
  const legs = ([-1, 1] as const).map((side) => {
    const root = { x: hip.x + side * DIM.hipW, y: hip.y };
    const limb = side < 0 ? pose.legL : pose.legR;
    const knee = step(root, limb[0], DIM.thigh);
    const foot = step(knee, limb[1], DIM.shin);
    return { side, pts: [root, knee, foot], foot, shin: limb[1] };
  });

  const shoulderY = DIM.shoulderY + pose.shoulderY;
  const arms = ([-1, 1] as const).map((side) => {
    const root = { x: side * sw, y: shoulderY };
    const limb = side < 0 ? pose.armL : pose.armR;
    const elbow = step(root, limb[0], DIM.upperArm);
    const hand = step(elbow, limb[1], DIM.foreArm);
    const shape = side < 0 ? pose.handL : pose.handR;
    // thumb always points up
    const angle = shape === "thumbUp" ? -90 * side : limb[1];
    return { side, pts: [root, elbow, hand], hand, angle, shape };
  });

  const headR = DIM.headR * DIM.headScale;
  const headY = suit ? shoulderY - headR + 6 : shoulderY - headR - 18;
  const profile = isProfile(action);
  const { x, y, w, h } = PUPPET_VIEWBOX;

  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} width={(height * w) / h} height={height} style={{ overflow: "visible", ...style }}>
      <g transform={facing === "left" ? "scale(-1 1)" : undefined}>
        <ellipse cx={0} cy={8} rx={110} ry={14} fill={INK} opacity={0.12} />
        {legs.map((leg) =>
          suit ? (
            <Tube key={leg.side} pts={leg.pts} width={40} color={outfit.trousers} />
          ) : (
            <Stick key={leg.side} pts={leg.pts} />
          ),
        )}
        {legs.map((leg) => (
          <Shoe key={leg.side} at={leg.foot} tilt={leg.shin * 0.3} dir={profile ? 1 : leg.side} />
        ))}
        <g transform={`translate(${pose.bodyX} ${pose.bodyY}) rotate(${pose.lean} 0 ${DIM.hipY})`}>
          {suit ? (
            <SuitTorso top={shoulderY} hip={DIM.hipY} sw={sw} jacket={outfit.jacket} tie={outfit.tie} />
          ) : (
            <>
              <path d={`M0 ${headY + headR - 6} L0 ${shoulderY + 4}`} stroke={INK} strokeWidth={12} strokeLinecap="round" />
              <TankTorso top={shoulderY} hip={DIM.hipY} sw={sw} shirt={outfit.shirt} stripe={outfit.stripe} />
            </>
          )}
          <g transform={`translate(0 ${headY}) rotate(${pose.headTilt} 0 ${headR}) scale(${DIM.headScale})`}>
            <Head>
              <Face expression={expression} open={mouthOpen} blink={blink} />
            </Head>
            {headFx}
          </g>
          {arms.map((arm) => (
            <g key={arm.side}>
              {suit ? <Tube pts={arm.pts} width={36} color={outfit.jacket} /> : <Stick pts={arm.pts} />}
              <g transform={handTransform(arm.hand, arm.angle, arm.side)}>
                <Hand shape={arm.shape} cuff={suit} />
              </g>
              {arm.side > 0 && holding ? (
                <g transform={`translate(${arm.hand.x} ${arm.hand.y})`}>{holding}</g>
              ) : null}
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
};
