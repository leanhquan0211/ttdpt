import { ffmpeg, probe } from "./process.mjs";

export function verifyVideo(
  file,
  {
    width,
    height,
    fps,
    expectedFrames,
    requireAudio,
    darkPixelThreshold = 0.1,
    blackMinSeconds = 0.1,
    audioCodec = "aac",
  },
) {
  const info = probe(file);
  const video = info.streams.find(({ codec_type }) => codec_type === "video");
  const audio = info.streams.find(({ codec_type }) => codec_type === "audio");
  const [numerator, denominator] = (video?.avg_frame_rate ?? "0/1")
    .split("/")
    .map(Number);
  const checks = {
    mp4: info.format.format_name.split(",").includes("mp4"),
    h264: video?.codec_name === "h264",
    yuv420p: video?.pix_fmt === "yuv420p",
    resolution: video?.width === width && video?.height === height,
    fps: numerator / denominator === fps,
    frames: Number(video?.nb_frames) === expectedFrames,
    duration:
      Math.abs(Number(info.format.duration) - expectedFrames / fps) <= 1 / fps,
    audio: requireAudio
      ? audio?.codec_name === audioCodec && audio?.channels === 2
      : !audio || audio.codec_name === audioCodec,
    audioDuration:
      !audio || Math.abs(Number(audio.duration) - expectedFrames / fps) <= 0.06,
  };
  const { stderr: videoLog } = ffmpeg(
    [
      "-v",
      "info",
      "-xerror",
      "-i",
      file,
      "-map",
      "0:v:0",
      "-an",
      "-vf",
      `blackdetect=d=${blackMinSeconds}:pic_th=0.98:pix_th=${darkPixelThreshold}`,
      "-f",
      "null",
      "-",
    ],
    { capture: true },
  );
  checks.blackFrames = !videoLog.includes("black_start:");
  let audioMetrics = {};
  if (audio) {
    audioMetrics = measureVolume(file);
    const { peakDbfs } = audioMetrics;
    checks.nonSilent = Number.isFinite(peakDbfs) && peakDbfs > -45;
    checks.peakBelowClipping = Number.isFinite(peakDbfs) && peakDbfs < 0;
  }
  const status = Object.values(checks).every(Boolean) ? "PASS" : "FAIL";
  return {
    status,
    file,
    checks,
    audioMetrics,
    streams: info.streams,
    format: info.format,
  };
}

export function measureVolume(file) {
  const { stderr } = ffmpeg(
    [
      "-v",
      "info",
      "-xerror",
      "-i",
      file,
      "-map",
      "0:a:0",
      "-vn",
      "-af",
      "volumedetect",
      "-f",
      "null",
      "-",
    ],
    { capture: true },
  );
  const peakDbfs = Number(
    stderr.match(/max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/)?.[1],
  );
  const meanDbfs = Number(
    stderr.match(/mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/)?.[1],
  );
  return { peakDbfs, meanDbfs };
}
