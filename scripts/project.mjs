import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { resolve, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { readJson } from "./process.mjs";
import { validateMiniaturePlan } from "./miniature-spec.mjs";

export const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
export const project = readJson("config/video.json");
export const timeline = readJson("references/timeline.json");
export const work = ".cache/render";
export const audioWork = ".cache/audio";
export const master = join("public", project.master);
export const output = process.env.OUTPUT_DIR || project.outputDirectory;
export const desktop = join(output, project.desktopName);
export const mobile = join(output, project.mobileName);
export const digest = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
export function writeJson(file, value) {
  mkdirSync(resolve(file, ".."), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
}
export function sourceFingerprint() {
  const files = [
    "config/video.json",
    "references/timeline.json",
    "scripts/render.mjs",
    "scripts/project.mjs",
    "remotion.config.ts",
    "package-lock.json",
  ];
  function walk(dir) {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, item.name);
      if (item.isDirectory()) walk(path);
      else files.push(path);
    }
  }
  walk("src");
  walk("public/fonts");
  return createHash("sha256")
    .update(
      JSON.stringify(
        files
          .sort()
          .map((f) => [
            relative(root, resolve(f)).replaceAll("\\", "/"),
            digest(f),
          ]),
      ),
    )
    .digest("hex");
}
export function prepare() {
  validateMiniaturePlan(timeline);
  if (project.sampleRate % project.fps)
    throw new Error("FPS phải chia hết sample rate để đồng hồ PCM chính xác.");
  if (!existsSync(join("public", project.voice)))
    throw new Error("Thiếu lời bình nguồn.");
  writeJson("public/miniature/props.json", {
    ...timeline,
    audio: project.master,
  });
  mkdirSync(work, { recursive: true });
  mkdirSync(audioWork, { recursive: true });
  mkdirSync(resolve(master, ".."), { recursive: true });
}
export const parts = [
  ...timeline.scenes.map((s) => ({
    first: s.from,
    last: s.from + s.duration - 1,
    name: `part-${s.id}.mp4`,
  })),
  {
    first: timeline.creditsFrom,
    last: timeline.duration - 1,
    name: "part-credits.mp4",
  },
];
