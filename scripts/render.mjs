import { mkdirSync, existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { bundle } from "@remotion/bundler";
import {
  renderStill,
  renderMedia,
  selectComposition,
} from "@remotion/renderer";
import {
  project,
  timeline,
  work,
  parts,
  prepare,
  sourceFingerprint,
  digest,
  writeJson,
} from "./project.mjs";

prepare();
const action = process.argv[2] || "still";
if (!["still", "smoke", "all"].includes(action))
  throw new Error("still [frames] | smoke [first] [last] | all");
const fingerprint = sourceFingerprint();
const serveUrl = await bundle({
  entryPoint: resolve("src/index.ts"),
  outDir: resolve(work, "bundle"),
  enableCaching: false,
});
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE;
const options = {
  ...(browserExecutable
    ? { browserExecutable, chromeMode: "chrome-for-testing" }
    : {}),
  chromiumOptions: { gl: "angle" },
  logLevel: "error",
  timeoutInMilliseconds: 180000,
};
const inputProps = { ...timeline, audio: "" };
const composition = await selectComposition({
  serveUrl,
  id: project.composition,
  inputProps,
  ...options,
});
if (action === "still") {
  const frames = (process.argv[3] || "80,6100,14000,23000")
    .split(",")
    .map(Number);
  mkdirSync(join(work, "proof"), { recursive: true });
  for (const frame of frames) {
    if (!Number.isInteger(frame) || frame < 0 || frame >= timeline.duration)
      throw new Error("Frame ngoài timeline.");
    await renderStill({
      serveUrl,
      composition,
      inputProps,
      frame,
      output: resolve(work, "proof", `${frame}.jpg`),
      imageFormat: "jpeg",
      jpegQuality: 95,
      ...options,
    });
    console.log("Đã dựng frame " + frame);
  }
} else {
  const targets =
    action === "all"
      ? parts
      : [
          {
            first: Number(process.argv[3] ?? 60),
            last: Number(process.argv[4] ?? 89),
            name: "smoke.mp4",
          },
        ];
  for (const part of targets) {
    if (
      !Number.isInteger(part.first) ||
      !Number.isInteger(part.last) ||
      part.first < 0 ||
      part.last < part.first ||
      part.last >= timeline.duration
    )
      throw new Error("Khoảng frame không hợp lệ.");
    const file = join(work, part.name),
      qaFile = file + ".qa.json";
    const cached = existsSync(qaFile)
      ? JSON.parse(readFileSync(qaFile, "utf8"))
      : null;
    if (
      existsSync(file) &&
      cached?.passed &&
      cached.fingerprint === fingerprint &&
      cached.first === part.first &&
      cached.last === part.last &&
      cached.sha256 === digest(file)
    ) {
      console.log("Dùng lại phần đã kiểm " + part.name);
      continue;
    }
    const audited = new Map();
    let previous = -100;
    await renderMedia({
      serveUrl,
      composition,
      inputProps,
      outputLocation: resolve(file),
      codec: "h264",
      muted: true,
      imageFormat: "jpeg",
      jpegQuality: 94,
      pixelFormat: "yuv420p",
      colorSpace: "bt709",
      x264Preset: "veryfast",
      crf: 17,
      concurrency: Number(process.env.MINIATURE_CONCURRENCY ?? 2),
      frameRange: [part.first, part.last],
      ...options,
      onBrowserLog: (l) => {
        if (l.text.startsWith("MINIATURE_FRAME:")) {
          const q = JSON.parse(l.text.slice(16));
          audited.set(q.frame, q);
        } else if (l.type === "error") console.error(l.text);
      },
      onProgress: (p) => {
        if (p.renderedFrames >= previous + 100) {
          previous = p.renderedFrames;
          console.log(
            part.name,
            p.renderedFrames,
            "/",
            part.last - part.first + 1,
          );
        }
      },
    });
    const missing = [];
    for (let f = part.first; f <= part.last; f++)
      if (!audited.has(f)) missing.push(f);
    const finite = [...audited.values()].every(
      (q) =>
        q.focus.every(Number.isFinite) &&
        Number.isFinite(q.span) &&
        q.drawCalls > 0,
    );
    const qa = {
      passed: !missing.length && finite,
      ...part,
      frames: audited.size,
      missing,
      finite,
      fingerprint,
      sha256: digest(file),
    };
    writeJson(qaFile, qa);
    if (!qa.passed) throw new Error("Thiếu hoặc lỗi coverage " + part.name);
    console.log("Hoàn tất " + part.name);
  }
}
