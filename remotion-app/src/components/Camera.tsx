import React from "react";
import { AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Beat, beatAt } from "../lib/planBeats";

/** Zoom punch per beat, shake on "shake" beats. */
export const Camera: React.FC<{ beats: Beat[]; children: React.ReactNode }> = ({
  beats,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const i = beatAt(beats, frame);
  const beat = beats[i];
  const prev = beats[i - 1];
  const local = frame - beat.startFrame;

  const s = spring({ frame: local, fps, config: { damping: 11, stiffness: 170, mass: 0.8 } });
  const fromZoom = prev?.zoom ?? 1;
  const zoom = fromZoom + (beat.zoom - fromZoom) * s;
  // Short extra "punch" on top of the settle.
  const punch = 0.05 * Math.exp(-local / 4);
  // two characters on screen: keep the frame wide and centred
  const focus = (b: Beat) => (b.guest ? 540 : b.x);
  const fromX = prev ? focus(prev) : focus(beat);
  const focusX = fromX + (focus(beat) - fromX) * s;

  let dx = 0;
  let dy = 0;
  let rot = 0;
  if (beat.shake) {
    const decay = Math.exp(-local / 9);
    dx = (random(`sx-${frame}`) - 0.5) * 46 * decay;
    dy = (random(`sy-${frame}`) - 0.5) * 46 * decay;
    rot = (random(`sr-${frame}`) - 0.5) * 3 * decay;
  }

  return (
    <AbsoluteFill
      style={{
        transformOrigin: `${focusX}px 900px`,
        transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${zoom + punch})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
