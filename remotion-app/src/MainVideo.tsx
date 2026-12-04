import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadMarker } from "@remotion/google-fonts/PermanentMarker";
import { Background, GROUND_Y } from "./components/Background";
import { Camera } from "./components/Camera";
import { Captions } from "./components/Captions";
import { Burst } from "./components/Sets";
import { ImagePop, PopProp } from "./components/CartoonProps";
import { SfxTrack } from "./components/SfxTrack";
import { Transition } from "./components/Transition";
import { planScenes, sceneAt } from "./lib/planScenes";
import { planSfx } from "./lib/planSfx";
import { Pose } from "./components/Stickman";
import { accentAt, accentTimes } from "./lib/accent";
import { mouthAt } from "./lib/lipSync";
import { CAST } from "./puppet/cast";
import { HeadExtras, HeldExtra } from "./puppet/Extras";
import { Puppet, PUPPET_VIEWBOX } from "./puppet/Puppet";
import { ActionName, Expression } from "./puppet/types";
import { Beat, beatAt, planBeats, Timeline, Word } from "./lib/planBeats";

loadFont("normal", { weights: ["900"], subsets: ["latin"] });
const { fontFamily } = loadMarker();

const CAST_MEMBER = CAST.boss;
const CHAR_H = 1120;
const CHAR_W = (CHAR_H * PUPPET_VIEWBOX.w) / PUPPET_VIEWBOX.h;
const CHAR_CX = CHAR_W / 2;
const CHAR_FEET = (-PUPPET_VIEWBOX.y / PUPPET_VIEWBOX.h) * CHAR_H;

const ACTION_FOR: Record<Pose, ActionName> = {
  idle: "talk",
  pointing: "point",
  shrugging: "shrug",
  running: "run",
  armsUp: "celebrate",
};

const actionFor = (beat: Beat | undefined, speaking: boolean): ActionName | undefined => {
  if (!beat) return undefined;
  const a = beat.action ?? ACTION_FOR[beat.pose];
  return a === "talk" && !speaking ? "idle" : a;
};

const Character: React.FC<{ beats: Beat[]; timeline: Timeline; words: Word[]; accents: number[] }> = ({
  beats,
  timeline,
  words,
  accents,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = beatAt(beats, frame);
  const beat = beats[i];
  const prev = beats[i - 1];
  const local = frame - beat.startFrame;
  const s = spring({ frame: local, fps, config: { damping: 13, stiffness: 190 } });
  const fromX = prev?.x ?? beat.x;
  const x = fromX + (beat.x - fromX) * s;
  const squash = spring({ frame: local, fps, config: { damping: 7, stiffness: 260 } });
  const sy = prev ? 0.9 + 0.1 * squash : 1;
  const sx = prev ? 1.06 - 0.06 * squash : 1;
  // shrink a little while sharing the frame with a guest
  const duo = (b?: Beat) => (b?.guest ? DUO_SCALE : 1);
  const size = duo(prev ?? beat) + (duo(beat) - duo(prev ?? beat)) * s;
  const speaking = isSpeaking(timeline, frame / fps);
  const mirrored = beat.facing === "left";

  return (
    <div
      style={{
        position: "absolute",
        left: x - CHAR_CX,
        top: GROUND_Y - CHAR_FEET,
        transformOrigin: `${CHAR_CX}px ${CHAR_FEET}px`,
        transform: `scale(${sx * size}, ${sy * size})`,
      }}
    >
      <Puppet
        cast={CAST_MEMBER}
        action={actionFor(beat, speaking)}
        fromAction={actionFor(prev, speaking)}
        since={prev ? local : undefined}
        accent={speaking ? accentAt(accents, frame / fps) : 0}
        expression={beat.expression}
        mouthOpen={mouthAt(timeline, words, frame, fps)}
        facing={beat.facing}
        height={CHAR_H}
        holding={
          beat.heldProp ? (
            <HeldExtra kind={beat.heldProp} signText={beat.signText} frame={frame} mirrored={mirrored} />
          ) : undefined
        }
        headFx={<HeadExtras accessories={beat.accessories} effects={beat.effects} frame={frame} mirrored={mirrored} />}
      />
    </div>
  );
};

const GUEST_X = 790;
const DUO_SCALE = 0.86;
const WALK_FRAMES = 14;
const GUEST_LOOK: Record<string, { action: ActionName; expression: Expression }> = {
  beginner: { action: "idle", expression: "neutral" },
  founder: { action: "think", expression: "smug" },
  skeptic: { action: "crossArms", expression: "deadpan" },
  investor: { action: "handsOnHips", expression: "smug" },
  worker: { action: "idle", expression: "happy" },
  employee: { action: "idle", expression: "tired" },
};

// guest reacts to big emotions, otherwise keeps their own look
const guestReaction = (id: string, main: Expression): { action: ActionName; expression: Expression } => {
  const base = GUEST_LOOK[id] ?? GUEST_LOOK.beginner;
  if (main === "shocked" || main === "panic") return { action: "panic", expression: "shocked" };
  if (main === "happy" || main === "laughing") return { action: "thumbsUp", expression: "happy" };
  if (main === "angry") return { action: base.action, expression: "sad" };
  return base;
};

const Guest: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const frame = useCurrentFrame();
  const i = beatAt(beats, frame);
  const id = beats[i]?.guest;
  if (!id || !CAST[id]) return null;
  let first = i;
  while (first > 0 && beats[first - 1].guest === id) first--;
  let last = i;
  while (last < beats.length - 1 && beats[last + 1].guest === id) last++;
  const enter = beats[first].startFrame;
  const leave = last < beats.length - 1 ? beats[last + 1].startFrame : Infinity;
  const inT = frame - enter;
  const outT = frame - (leave - WALK_FRAMES);
  const walking = inT < WALK_FRAMES || outT >= 0;
  const x = inT < WALK_FRAMES
    ? GUEST_X + (1 - inT / WALK_FRAMES) * 520
    : outT >= 0
      ? GUEST_X + (outT / WALK_FRAMES) * 520
      : GUEST_X;
  const react = guestReaction(id, beats[i].expression);
  const prevReact = i > first ? guestReaction(id, beats[i - 1].expression) : null;
  const since = Math.min(inT - WALK_FRAMES, frame - beats[i].startFrame);

  return (
    <div style={{ position: "absolute", left: x - CHAR_CX * DUO_SCALE, top: GROUND_Y - CHAR_FEET * DUO_SCALE }}>
      <Puppet
        cast={CAST[id]}
        action={walking ? "walk" : react.action}
        fromAction={walking ? undefined : inT - WALK_FRAMES < frame - beats[i].startFrame ? "walk" : prevReact?.action}
        since={walking ? undefined : since}
        expression={react.expression}
        facing={outT >= 0 ? "right" : "left"}
        height={CHAR_H * DUO_SCALE}
        blinkSeed={7}
      />
    </div>
  );
};

const BurstAt: React.FC<{ x: number }> = ({ x }) => <Burst age={useCurrentFrame()} x={x} />;

const MUSIC_FULL = 0.18;
const MUSIC_DUCKED = 0.07;

const isSpeaking = (timeline: Timeline, t: number) =>
  timeline.sentences.some((s) => t >= s.start - 0.25 && t <= s.end + 0.25);

const popSlots = (beat: Beat): { x: number; y: number; size: number; rotate: number }[] => {
  if (beat.x < 540) {
    return [
      { x: 840, y: 470, size: 250, rotate: 8 },
      { x: 760, y: 790, size: 200, rotate: -10 },
      { x: 930, y: 1000, size: 160, rotate: 12 },
    ];
  }
  if (beat.x > 540) {
    return [
      { x: 240, y: 470, size: 250, rotate: -8 },
      { x: 320, y: 790, size: 200, rotate: 10 },
      { x: 150, y: 1000, size: 160, rotate: -12 },
    ];
  }
  return [
    { x: 210, y: 460, size: 220, rotate: -10 },
    { x: 870, y: 540, size: 220, rotate: 10 },
    { x: 200, y: 880, size: 170, rotate: 6 },
  ];
};

export const MainVideo: React.FC<{ timeline: Timeline }> = ({ timeline }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const beats = useMemo(
    () => planBeats(timeline, fps, durationInFrames),
    [timeline, fps, durationInFrames],
  );
  const frame = useCurrentFrame();
  const scenes = useMemo(() => planScenes(beats, fps, timeline.ai), [beats, fps, timeline.ai]);
  const scene = scenes[sceneAt(scenes, frame)];
  const theme = scene.theme;
  const cues = useMemo(
    () => planSfx(beats, scenes.slice(1).map((s) => s.startFrame)),
    [beats, scenes],
  );
  const words = useMemo(() => timeline.sentences.flatMap((s) => s.words), [timeline]);
  const accents = useMemo(() => accentTimes(words), [words]);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <Camera beats={beats}>
        <Background beats={beats} theme={theme} image={scene.image} sceneStart={scene.startFrame} set={scene.set} />
        {beats.map((beat) =>
          beat.burst ? (
            <Sequence
              key={`b${beat.index}`}
              from={beat.startFrame}
              durationInFrames={Math.max(1, beat.endFrame - beat.startFrame)}
              layout="none"
            >
              <BurstAt x={beat.x} />
            </Sequence>
          ) : null,
        )}
        {beats.map((beat) =>
          beat.metaphorImage ? (
            <Sequence
              key={`m${beat.index}`}
              from={beat.startFrame}
              durationInFrames={Math.max(1, beat.endFrame - beat.startFrame)}
              layout="none"
            >
              <ImagePop src={beat.metaphorImage} x={beat.x > 540 ? 300 : 780} y={800} size={600} delay={2} rotate={beat.x > 540 ? -4 : 4} />
            </Sequence>
          ) : null,
        )}
        <Guest beats={beats} />
        <Character beats={beats} timeline={timeline} words={words} accents={accents} />
        {beats.map((beat) => {
          const slots = popSlots(beat);
          return (
            <Sequence
              key={beat.index}
              from={beat.startFrame}
              durationInFrames={Math.max(1, beat.endFrame - beat.startFrame)}
              layout="none"
            >
              {beat.pops.slice(0, beat.metaphorImage ? 1 : 3).map((kind, k) => (
                <PopProp key={kind} kind={kind} {...slots[beat.metaphorImage ? k + 1 : k]} delay={2 + k * 4} />
              ))}
            </Sequence>
          );
        })}
      </Camera>
      <Captions words={words} fontFamily={fontFamily} highlight={scene.image ? "#fff200" : theme.highlight} />
      <Transition scenes={scenes} />
      {timeline.hasSfx ? <SfxTrack cues={cues} /> : null}
      {timeline.hasVoiceover ? <Audio src={staticFile("voiceover.mp3")} /> : null}
      {timeline.hasMusic ? (
        <Audio
          src={staticFile("music.mp3")}
          loop
          volume={(f) => (isSpeaking(timeline, f / fps) ? MUSIC_DUCKED : MUSIC_FULL)}
        />
      ) : null}
    </AbsoluteFill>
  );
};
