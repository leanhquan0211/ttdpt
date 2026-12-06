import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

export function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
}

export function run(command, args, { capture = false } = {}) {
  const result = spawnSync(command, args, {
    windowsHide: true,
    encoding: "utf8",
    maxBuffer: 128 * 1024 * 1024,
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${command} thoát với mã ${result.status ?? result.signal}. ${result.stderr?.trim() ?? ""}`,
    );
  }
  return result;
}

export function probe(file) {
  const { stdout } = run(
    process.env.FFPROBE_PATH || "ffprobe",
    ["-v", "error", "-show_format", "-show_streams", "-of", "json", file],
    { capture: true },
  );
  return JSON.parse(stdout);
}

export function ffmpeg(args, options) {
  return run(
    process.env.FFMPEG_PATH || "ffmpeg",
    ["-nostdin", "-hide_banner", ...args],
    options,
  );
}
