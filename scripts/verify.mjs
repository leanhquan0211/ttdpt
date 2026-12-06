import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { ffmpeg, probe, run } from "./process.mjs";
import { verifyVideo } from "./verify-video.mjs";
import { compareMaster, decodeMovieAudio } from "./audio-diagnostics.mjs";
import {
  project,
  timeline,
  desktop,
  mobile,
  master,
  work,
  digest,
  writeJson,
  output,
} from "./project.mjs";

mkdirSync(work, { recursive: true });
const reports = [];
for (const [kind, file, audioCodec] of [
  ["desktop", desktop, "mp3"],
  ["mobile", mobile, "aac"],
]) {
  const video = verifyVideo(file, {
    width: project.width,
    height: project.height,
    fps: project.fps,
    expectedFrames: timeline.duration,
    requireAudio: true,
    audioCodec,
  });
  const decoded = decodeMovieAudio(file, join(work, `${kind}-decoded.wav`));
  const audio = compareMaster(master, decoded);
  // AAC stores a padded final frame; accept at most one codec frame beyond the target.
  // compareMaster still checks every target sample, including the opening and ending.
  const padding = audio.decodedSamples - audio.totalSamples;
  const samplesValid =
    padding >= 0 && padding < (audioCodec === "aac" ? 1024 : 1152);
  const { stdout: frames } = ffmpeg(
    [
      "-v",
      "error",
      "-xerror",
      "-i",
      file,
      "-map",
      "0:v:0",
      "-an",
      "-vf",
      "scale=160:90",
      "-f",
      "framemd5",
      "-",
    ],
    { capture: true },
  );
  const decodedFrames = frames
    .split("\n")
    .filter((l) => l && !l.startsWith("#")).length;
  const { stdout: pts } = run(
    process.env.FFPROBE_PATH || "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "frame=best_effort_timestamp_time",
      "-of",
      "csv=p=0",
      file,
    ],
    { capture: true },
  );
  const timestamps = pts
    .split(/\r?\n/)
    .map((s) => s.trim().split(",")[0])
    .filter(Boolean)
    .map(Number);
  const cadence =
    timestamps.length === timeline.duration &&
    timestamps.every(
      (t, i) => Number.isFinite(t) && Math.abs(t - i / project.fps) < 0.00001,
    );
  const { stderr: levels } = ffmpeg(
    [
      "-v",
      "info",
      "-xerror",
      "-i",
      file,
      "-map",
      "0:a:0",
      "-af",
      "loudnorm=I=-16:TP=-1.7:LRA=11:print_format=json",
      "-f",
      "null",
      "-",
    ],
    { capture: true },
  );
  const loudness = JSON.parse(
    levels.match(/\{\s*"input_i"[\s\S]*?\}/)?.[0] || "{}",
  );
  const loudnessPass =
    Math.abs(Number(loudness.input_i) + 16) < 1 &&
    Number(loudness.input_tp) < -0.8;
  const { stdout: bitstreamHash } = ffmpeg(
    [
      "-v",
      "error",
      "-i",
      file,
      "-map",
      "0:v:0",
      "-c:v",
      "copy",
      "-an",
      "-f",
      "hash",
      "-hash",
      "sha256",
      "-",
    ],
    { capture: true },
  );
  const passed =
    video.status === "PASS" &&
    samplesValid &&
    !audio.lost.length &&
    decodedFrames === timeline.duration &&
    cadence &&
    loudnessPass;
  reports.push({
    kind,
    file,
    sha256: digest(file),
    bytes: Number(probe(file).format.size),
    passed,
    video,
    audio,
    cadence,
    decodedFrames,
    loudness,
    bitstreamHash: bitstreamHash.trim(),
  });
  console.log({
    kind,
    passed,
    decodedFrames,
    padding,
    minAudioCorrelation: audio.minCorrelation,
  });
}
const samePicture = reports[0].bitstreamHash === reports[1].bitstreamHash;
const passed = samePicture && reports.every((r) => r.passed);
writeJson(join(output, "delivery.json"), {
  passed,
  samePicture,
  frames: timeline.duration,
  fps: project.fps,
  seconds: timeline.duration / project.fps,
  reports,
});
if (!passed) throw new Error("Kiểm tra chưa đạt; xem delivery.json.");
console.log("Hai bản final đạt kiểm kỹ thuật, hình ảnh cùng bitstream.");
