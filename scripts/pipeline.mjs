import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ffmpeg, probe, readJson, run } from "./process.mjs";
import { normalizeFilmMaster } from "./mastering.mjs";
import { readPcm16 } from "./audio-diagnostics.mjs";
import { createHash } from "node:crypto";
import {
  project,
  timeline,
  prepare,
  master,
  work,
  audioWork,
  desktop,
  mobile,
  output,
  parts,
  digest,
  sourceFingerprint,
  writeJson,
} from "./project.mjs";

const action = process.argv[2];
prepare();
if (action === "prepare")
  console.log(
    "Đã kiểm timeline và chuẩn bị dữ liệu Studio. Chạy npm run audio nếu chưa có master.",
  );
else if (action === "audio") {
  const voice = join(audioWork, "voice-over.wav");
  ffmpeg(
    [
      "-y",
      "-v",
      "error",
      "-xerror",
      "-i",
      join("public", project.voice),
      "-c:a",
      "pcm_s16le",
      voice,
    ],
    { capture: true },
  );
  const pcm = readPcm16(voice, 2),
    reference = readJson("references/voice.json");
  const pcmHash = createHash("sha256")
    .update(Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength))
    .digest("hex");
  if (
    pcmHash !== reference.pcmS16leSha256 ||
    pcm.length / 2 !== (timeline.duration * project.sampleRate) / project.fps
  )
    throw new Error(
      "Lời bình không khớp timeline/hash đã duyệt. Cập nhật voice.json sau khi duyệt lời mới.",
    );
  run(process.env.PYTHON_PATH || "python", ["scripts/sound.py"]);
  ffmpeg(
    [
      "-y",
      "-v",
      "error",
      "-xerror",
      ...["voice-over.wav", "music.wav", "ambience.wav", "effects.wav"].flatMap(
        (f) => ["-i", join(audioWork, f)],
      ),
      "-filter_complex",
      "[0:a]asplit=2[voice][key];[1:a]volume=3,equalizer=f=2500:t=q:w=1:g=-4[bed];[bed][key]sidechaincompress=threshold=0.025:ratio=5:attack=20:release=400[music];[voice][music][2:a][3:a]amix=inputs=4:normalize=0[mix]",
      "-map",
      "[mix]",
      "-ar",
      String(project.sampleRate),
      "-ac",
      "2",
      "-c:a",
      "pcm_f32le",
      join(audioWork, "premaster.wav"),
    ],
    { capture: true },
  );
  const measured = normalizeFilmMaster(
    join(audioWork, "premaster.wav"),
    master,
    (timeline.duration * project.sampleRate) / project.fps,
  );
  writeJson(join(audioWork, "mastering.json"), {
    targetLUFS: -16,
    measured,
    voicePcmSha256: pcmHash,
    masterSha256: digest(master),
  });
  console.log(
    "Đã tạo master: lời bình nguyên PCM, nhạc/ambience/Foley bằng mã.",
  );
} else if (action === "export") {
  if (existsSync(desktop) || existsSync(mobile))
    throw new Error(
      "Đã có final. Chọn OUTPUT_DIR khác để bảo vệ bản đã duyệt.",
    );
  const fingerprint = sourceFingerprint();
  let next = 0;
  for (const part of parts) {
    const file = join(work, part.name),
      qa = readJson(file + ".qa.json");
    const v = probe(file).streams.find((s) => s.codec_type === "video");
    if (
      part.first !== next ||
      qa.first !== part.first ||
      qa.last !== part.last ||
      !qa.passed ||
      qa.frames !== part.last - part.first + 1 ||
      qa.fingerprint !== fingerprint ||
      qa.sha256 !== digest(file) ||
      Number(v.nb_frames) !== qa.frames
    )
      throw new Error("Phần hình thiếu/hỏng/khác source: " + part.name);
    next = part.last + 1;
  }
  if (next !== timeline.duration) throw new Error("Phim chưa đủ khung.");
  writeFileSync(
    join(work, "parts.ffconcat"),
    "ffconcat version 1.0\n" +
      parts
        .map(
          (p) =>
            `file '${p.name}'\nduration ${((p.last - p.first + 1) / project.fps).toFixed(9)}\n`,
        )
        .join(""),
  );
  const picture = join(work, "picture.mp4");
  ffmpeg(
    [
      "-y",
      "-v",
      "error",
      "-xerror",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      join(work, "parts.ffconcat"),
      "-map",
      "0:v:0",
      "-c:v",
      "copy",
      "-an",
      picture,
    ],
    { capture: true },
  );
  mkdirSync(output, { recursive: true });
  ffmpeg(
    [
      "-n",
      "-v",
      "error",
      "-xerror",
      "-i",
      picture,
      "-i",
      master,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "320k",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-t",
      String(timeline.duration / project.fps),
      "-movflags",
      "+faststart",
      desktop,
    ],
    { capture: true },
  );
  exportMobile();
  exportCompanions();
  run(process.execPath, ["scripts/verify.mjs"]);
} else if (action === "mobile") {
  exportMobile();
  exportCompanions();
} else throw new Error("prepare | audio | export | mobile");

function exportMobile() {
  if (existsSync(mobile))
    throw new Error("Bản mobile đã tồn tại; không ghi đè.");
  if (!existsSync(master))
    throw new Error("Chạy npm run audio trước để dùng master lossless.");
  ffmpeg(
    [
      "-n",
      "-v",
      "error",
      "-xerror",
      "-i",
      desktop,
      "-i",
      master,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-profile:a",
      "aac_low",
      "-b:a",
      "256k",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-t",
      String(timeline.duration / project.fps),
      "-movflags",
      "+faststart",
      mobile,
    ],
    { capture: true },
  );
}
function exportCompanions() {
  ffmpeg(
    [
      "-y",
      "-v",
      "error",
      "-i",
      desktop,
      "-ss",
      "1.35",
      "-frames:v",
      "1",
      "-update",
      "1",
      join(output, "poster.jpg"),
    ],
    { capture: true },
  );
  for (const file of ["CREDITS.md", "LICENSE-LEMO-MIT.txt", "LICENSE-LEMO.txt"])
    copyFileSync(join("docs/miniature", file), join(output, file));
  const tc = (f) =>
    new Date(Math.round((f / project.fps) * 1000))
      .toISOString()
      .slice(11, 23)
      .replace(".", ",");
  writeFileSync(
    join(output, "subtitles_vi.srt"),
    timeline.captions
      .map((c, i) => {
        const end = Math.min(
          Math.max(
            c.to + Math.round(0.6 * project.fps),
            c.from + Math.round(1.8 * project.fps),
          ),
          timeline.captions[i + 1]?.from ?? timeline.creditsFrom,
        );
        return `${i + 1}\n${tc(c.from)} --> ${tc(end)}\n${c.lines.join("\n")}\n`;
      })
      .join("\n"),
  );
}
