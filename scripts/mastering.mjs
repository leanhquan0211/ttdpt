import { ffmpeg } from "./process.mjs";

export function normalizeFilmMaster(input, output, samples) {
  const args = ["-v", "info", "-xerror", "-i", input, "-map", "0:a:0"];
  const filter = "loudnorm=I=-16:TP=-1.7:LRA=11";
  const { stderr } = ffmpeg(
    [...args, "-af", `${filter}:print_format=json`, "-f", "null", "-"],
    { capture: true },
  );
  const measured = JSON.parse(
    stderr.match(/\{\s*"input_i"[\s\S]*?\}/)?.[0] ?? "{}",
  );
  const keys = {
    I: "input_i",
    TP: "input_tp",
    LRA: "input_lra",
    thresh: "input_thresh",
  };
  const values = Object.entries(keys).map(
    ([key, name]) => `measured_${key}=${measured[name]}`,
  );
  if (!Number.isFinite(Number(measured.input_i)))
    throw new Error("FFmpeg không đo được LUFS của bản phối.");
  ffmpeg(
    [
      "-y",
      ...args,
      "-af",
      `${filter}:${values.join(":")}:offset=${measured.target_offset}:linear=true,aresample=48000,asetpts=N/SR/TB,apad=whole_len=${samples},atrim=end_sample=${samples}`,
      "-ar",
      "48000",
      "-ac",
      "2",
      "-c:a",
      "pcm_s16le",
      output,
    ],
    { capture: true },
  );
  return measured;
}
