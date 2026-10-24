import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import { Cue } from "../lib/planSfx";

export const SfxTrack: React.FC<{ cues: Cue[] }> = ({ cues }) => (
  <>
    {cues.map((c, i) => (
      <Sequence key={i} from={c.frame} durationInFrames={30} layout="none">
        <Audio src={staticFile(`sfx/${c.name}.wav`)} volume={c.volume} />
      </Sequence>
    ))}
  </>
);
