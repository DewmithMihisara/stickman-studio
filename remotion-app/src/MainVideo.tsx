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
import { Background, GROUND_Y } from "./components/Background";
import { Camera } from "./components/Camera";
import { Captions } from "./components/Captions";
import { PopProp } from "./components/CartoonProps";
import { Stickman } from "./components/Stickman";
import { Beat, beatAt, planBeats, Timeline } from "./lib/planBeats";

const { fontFamily } = loadFont("normal", { weights: ["900"], subsets: ["latin"] });

const CHAR_H = 1000;
const CHAR_W = (CHAR_H * 5) / 7;
// Stickman viewBox is "-50 -100 500 700": body centre x=200, feet y≈566.
const CHAR_CX = ((200 + 50) / 500) * CHAR_W;
const CHAR_FEET = ((566 + 100) / 700) * CHAR_H;

const Character: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = beatAt(beats, frame);
  const beat = beats[i];
  const prev = beats[i - 1];
  const local = frame - beat.startFrame;
  const s = spring({ frame: local, fps, config: { damping: 13, stiffness: 190 } });
  const fromX = prev?.x ?? beat.x;
  const x = fromX + (beat.x - fromX) * s;
  // Squash on each beat, spring back with a little stretch.
  const squash = spring({ frame: local, fps, config: { damping: 7, stiffness: 260 } });
  const sy = prev ? 0.9 + 0.1 * squash : 1;
  const sx = prev ? 1.06 - 0.06 * squash : 1;

  return (
    <div
      style={{
        position: "absolute",
        left: x - CHAR_CX,
        top: GROUND_Y - CHAR_FEET,
        transformOrigin: `${CHAR_CX}px ${CHAR_FEET}px`,
        transform: `scale(${sx}, ${sy})`,
      }}
    >
      <Stickman
        height={CHAR_H}
        pose={beat.pose}
        fromPose={prev?.pose}
        poseProgress={prev ? s : 1}
        expression={beat.expression}
        facing={beat.facing}
        heldProp={beat.heldProp}
        signText={beat.signText}
        accessories={beat.accessories}
        effects={beat.effects}
      />
    </div>
  );
};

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
  const words = useMemo(() => timeline.sentences.flatMap((s) => s.words), [timeline]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#f7f3e8" }}>
      <Camera beats={beats}>
        <Background beats={beats} />
        <Character beats={beats} />
        {beats.map((beat) => {
          const slots = popSlots(beat);
          return (
            <Sequence
              key={beat.index}
              from={beat.startFrame}
              durationInFrames={Math.max(1, beat.endFrame - beat.startFrame)}
              layout="none"
            >
              {beat.pops.map((kind, k) => (
                <PopProp key={kind} kind={kind} {...slots[k]} delay={2 + k * 4} />
              ))}
            </Sequence>
          );
        })}
      </Camera>
      <Captions words={words} fontFamily={fontFamily} />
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
