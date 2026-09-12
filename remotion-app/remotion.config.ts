import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// Build timeline.json before bundling (skip with REMOTION_SKIP_PREPARE=1).
import { execFileSync } from "node:child_process";
import path from "node:path";

if (process.env.REMOTION_SKIP_PREPARE !== "1") {
  execFileSync(process.execPath, [path.join(process.cwd(), "scripts", "prepare.mjs")], {
    stdio: "inherit",
  });
}
