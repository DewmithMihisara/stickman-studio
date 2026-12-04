import React from "react";
import { useCurrentFrame } from "remotion";
import { isProfile, kneeBend, lifeOf, poseAt } from "./actions";
import { Shoe, Stick, SuitTorso, TankTorso, Tube } from "./Body";
import { Face } from "./Face";
import { Hand } from "./Hand";
import { Head } from "./Head";
import { DIM, ik, lerpPose, Pt, shoulderWidth, step } from "./rig";
import { ActionName, CastMember, Expression, INK, Pose } from "./types";

export type PuppetProps = {
  cast: CastMember;
  action?: ActionName;
  /** Action to blend from, with blend 0..1. */
  fromAction?: ActionName;
  blend?: number;
  /** Frames since the action changed; replaces blend with a wind-up and overshoot. */
  since?: number;
  /** Frame for the action clock (defaults to the current frame). */
  frame?: number;
  expression?: Expression;
  /** 0..1 lip-sync mouth opening. */
  mouthOpen?: number;
  /** 0..1 speech emphasis, adds nods and hand beats. */
  accent?: number;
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

const HAND_SCALE = 1.25;
const LAG = 3;

const handTransform = (at: Pt, angle: number, side: 1 | -1) =>
  `translate(${at.x} ${at.y}) rotate(${-angle}) scale(${side * HAND_SCALE} ${HAND_SCALE})`;

const WIND = 3;
const WIND_DEPTH = 0.07;
/** Pulls back first, then springs past the new pose and settles. */
export const transitionCurve = (since: number) => {
  if (since <= 0) return 0;
  if (since < WIND) return -WIND_DEPTH * Math.sin(((since / WIND) * Math.PI) / 2);
  const x = (since - WIND) / 14;
  if (x > 1.6) return 1;
  return 1 - (1 + WIND_DEPTH) * Math.exp(-4 * x) * Math.cos(5 * x);
};

const blendedPose = (f: number, sw: number, action: ActionName, from: ActionName | undefined, b: number): Pose => {
  const to = poseAt(action, f, sw);
  return from && from !== action && b !== 1 ? lerpPose(poseAt(from, f, sw), to, b) : to;
};

const angleLerp = (a: number, b: number, t: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * t;

export const Puppet: React.FC<PuppetProps> = ({
  cast,
  action = "idle",
  fromAction,
  blend = 1,
  since,
  frame,
  expression = "neutral",
  mouthOpen = 0,
  accent = 0,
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

  const b = since === undefined ? blend : transitionCurve(since);
  const bLag = since === undefined ? blend : transitionCurve(since - LAG);
  const pose = blendedPose(f, sw, action, fromAction, b);
  const lag = blendedPose(f - LAG, sw, action, fromAction, bLag);

  // follow-through: head and forearms trail the body
  pose.headTilt += (lag.lean - pose.lean) * 0.8 + (lag.bodyX - pose.bodyX) * 0.12;
  pose.armL = [pose.armL[0], angleLerp(pose.armL[1], lag.armL[1], 0.3)];
  pose.armR = [pose.armR[0], angleLerp(pose.armR[1], lag.armR[1], 0.3)];

  const fromLife = fromAction ? lifeOf(fromAction) : lifeOf(action);
  const life = fromLife + (lifeOf(action) - fromLife) * Math.min(1, Math.max(0, b));
  const seed = blinkSeed * 1.7;
  const breath = Math.sin((f / 80) * Math.PI * 2 + seed);
  const sway = Math.sin((f / 170) * Math.PI * 2 + seed);
  pose.squash += 0.012 * breath * life;
  pose.shoulderY -= 2 * breath * life;
  pose.bodyX += 7 * sway * life;
  pose.lean += 1.5 * sway * life;
  pose.headTilt -= 1.5 * sway * life;

  pose.headTilt += accent * 6;
  pose.bodyY += accent * 4;
  pose.squash -= accent * 0.015;
  pose.armR = [pose.armR[0] + accent * 9, pose.armR[1] + accent * 14];

  const cycle = (f + blinkSeed * 37) % 110;
  const blink = cycle < 3 ? 1 : cycle < 5 ? 0.5 : 0;

  const knees = kneeBend(action);
  // side view: hips, shoulders and torso narrow
  const prof = (isProfile(action) ? b : 0) + (fromAction && isProfile(fromAction) ? 1 - b : 0);
  const side3 = Math.max(0, Math.min(1, prof));
  const hipW = DIM.hipW * (1 - side3 * 0.75);
  const armRoot = sw * (1 - side3 * 0.7);
  const hip: Pt = { x: pose.bodyX, y: DIM.hipY + pose.bodyY };
  const legs = ([-1, 1] as const).map((side) => {
    const root = { x: hip.x + side * hipW, y: hip.y };
    const [fx, fy] = side < 0 ? pose.footL : pose.footR;
    const [thigh, shin] = ik(root, { x: fx, y: fy }, DIM.thigh, DIM.shin, knees, side);
    const knee = step(root, thigh, DIM.thigh);
    const foot = step(knee, shin, DIM.shin);
    return { side, pts: [root, knee, foot], foot, shin };
  });

  const shoulderY = DIM.shoulderY + pose.shoulderY;
  const arms = ([-1, 1] as const).map((side) => {
    const root = { x: side * armRoot, y: shoulderY };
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
  const profile = side3 > 0.5;
  const sx = (1 + (1 - pose.squash) * 0.6) * (1 - side3 * 0.22);
  const look = Math.max(-1, Math.min(1, pose.look));
  const { x, y, w, h } = PUPPET_VIEWBOX;
  // far arm first so it can sit behind the torso in side view
  const armViews = arms.map((arm) => (
    <g key={arm.side}>
      {suit ? <Tube pts={arm.pts} width={38} color={outfit.jacket} /> : <Stick pts={arm.pts} />}
      <g transform={handTransform(arm.hand, arm.angle, arm.side)}>
        <Hand shape={arm.shape} cuff={suit} />
      </g>
      {arm.side > 0 && holding ? <g transform={`translate(${arm.hand.x} ${arm.hand.y})`}>{holding}</g> : null}
    </g>
  ));

  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} width={(height * w) / h} height={height} style={{ overflow: "visible", ...style }}>
      <g transform={facing === "left" ? "scale(-1 1)" : undefined}>
        <ellipse cx={pose.bodyX * 0.5} cy={8} rx={110 - Math.max(0, -pose.bodyY) * 0.2} ry={14} fill={INK} opacity={0.12} />
        {legs.map((leg) =>
          suit ? (
            <Tube key={leg.side} pts={leg.pts} width={42} color={outfit.trousers} />
          ) : (
            <Stick key={leg.side} pts={leg.pts} />
          ),
        )}
        {legs.map((leg) => (
          <Shoe key={leg.side} at={leg.foot} tilt={profile ? -leg.shin * 0.4 : -leg.shin * 0.25} dir={profile ? 1 : leg.side} />
        ))}
        <g
          transform={`translate(${pose.bodyX} ${pose.bodyY}) rotate(${pose.lean} 0 ${DIM.hipY}) translate(0 ${DIM.hipY}) scale(${sx} ${pose.squash}) translate(0 ${-DIM.hipY})`}
        >
          {profile ? armViews.slice(0, 1) : null}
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
              <g transform={`translate(${look * 26} 0) scale(${1 - Math.abs(look) * 0.14} 1)`}>
                <Face expression={expression} open={mouthOpen} blink={blink} />
              </g>
            </Head>
            {headFx}
          </g>
          {profile ? armViews.slice(1) : armViews}
        </g>
      </g>
    </svg>
  );
};
