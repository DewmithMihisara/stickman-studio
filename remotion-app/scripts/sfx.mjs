// Synthesizes the default SFX kit with ffmpeg. Existing files are kept.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const N = "(random(0)*2-1)";

export const SFX = {
  pop: { d: 0.14, expr: "0.9*sin(2*PI*(380*t+2600*t*t))*exp(-t*34)" },
  whoosh: { d: 0.42, expr: `${N}*pow(sin(PI*t/0.42),3)`, filter: "highpass=f=500,lowpass=f=2600,volume=1.5" },
  ding: { d: 0.9, expr: "0.6*(sin(2*PI*1318*t)+0.45*sin(2*PI*2637*t)+0.2*sin(2*PI*3951*t))*exp(-t*5.5)" },
  boom: { d: 0.7, expr: `0.8*(sin(2*PI*(95-60*t)*t)+0.35*${N})*exp(-t*6.5)`, filter: "lowpass=f=900" },
  buzz: { d: 0.38, expr: "0.35*(sin(2*PI*150*t)+sin(2*PI*153*t)+0.6*sin(2*PI*300*t))*lt(t,0.3)", filter: "lowpass=f=1800" },
  tick: { d: 0.05, expr: "0.6*sin(2*PI*2200*t)*exp(-t*110)" },
};

export const ensureSfx = (dir) => {
  fs.mkdirSync(dir, { recursive: true });
  let made = 0;
  for (const [name, s] of Object.entries(SFX)) {
    const out = path.join(dir, `${name}.wav`);
    if (fs.existsSync(out)) continue;
    const args = ["-v", "error", "-y", "-f", "lavfi", "-i", `aevalsrc='${s.expr}':s=44100:d=${s.d}`];
    const fade = `afade=t=out:st=${(s.d - 0.02).toFixed(3)}:d=0.02`;
    args.push("-af", s.filter ? `${s.filter},${fade}` : fade, "-ac", "1", out);
    execFileSync("ffmpeg", args);
    made++;
  }
  return made;
};
