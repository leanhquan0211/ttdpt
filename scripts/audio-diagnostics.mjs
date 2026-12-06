import { readFileSync } from "node:fs";
import { ffmpeg } from "./process.mjs";

export const rate = 48000;

export function readPcm16(file, channels) {
  return parsePcm16(readFileSync(file), channels, file);
}

export function parsePcm16(bytes, channels, name = "WAV") {
  if (
    bytes.length < 12 ||
    bytes.toString("ascii", 0, 4) !== "RIFF" ||
    bytes.toString("ascii", 8, 12) !== "WAVE"
  ) {
    throw new Error(`WAV PCM không hợp lệ • ${name}`);
  }
  const riffEnd = bytes.readUInt32LE(4) + 8;
  if (riffEnd > bytes.length || riffEnd < 12)
    throw new Error(`WAV thiếu dữ liệu RIFF • ${name}`);
  let validFormat = false;
  for (let i = 12; i + 8 <= riffEnd; ) {
    const tag = bytes.toString("ascii", i, i + 4);
    const size = bytes.readUInt32LE(i + 4);
    const start = i + 8;
    const end = start + size;
    if (end > riffEnd)
      throw new Error(`WAV thiếu dữ liệu của chunk ${tag} • ${name}`);
    if (tag === "fmt ") {
      const encoding = size >= 16 ? bytes.readUInt16LE(start) : 0;
      const extendedPcm =
        encoding === 0xfffe &&
        size >= 40 &&
        bytes.readUInt16LE(start + 16) >= 22 &&
        bytes.readUInt16LE(start + 18) === 16 &&
        bytes.toString("hex", start + 24, start + 40) ===
          "0100000000001000800000aa00389b71";
      validFormat =
        (encoding === 1 || extendedPcm) &&
        bytes.readUInt16LE(start + 2) === channels &&
        bytes.readUInt32LE(start + 4) === rate &&
        bytes.readUInt32LE(start + 8) === rate * channels * 2 &&
        bytes.readUInt16LE(start + 12) === channels * 2 &&
        bytes.readUInt16LE(start + 14) === 16;
      if (!validFormat)
        throw new Error(
          `WAV phải là PCM signed 16-bit, 48 kHz, ${channels} kênh • ${name}`,
        );
    }
    if (tag === "data") {
      if (!validFormat || size === 0 || size % (2 * channels)) {
        throw new Error(
          `WAV thiếu định dạng hoặc không đủ mẫu cho mọi kênh • ${name}`,
        );
      }
      return new Int16Array(bytes.buffer, bytes.byteOffset + start, size / 2);
    }
    i = end + (size % 2);
  }
  throw new Error(`WAV thiếu dữ liệu PCM • ${name}`);
}

export function signalBounds(samples) {
  const step = 240;
  const threshold = 32768 * 10 ** (-48 / 20);
  let first = null;
  let end = 0;
  let peak = 0;
  let fullScaleSamples = 0;
  for (let i = 0; i < samples.length; i += step) {
    const limit = Math.min(i + step, samples.length);
    let sum = 0;
    for (let j = i; j < limit; j++) {
      const value = samples[j];
      sum += value ** 2;
      peak = Math.max(peak, Math.abs(value));
      if (value === 32767 || value === -32768) fullScaleSamples++;
    }
    if (sum > (limit - i) * threshold ** 2) {
      first ??= i;
      end = limit;
    }
  }
  if (first === null) throw new Error("Không phát hiện được lời đọc.");
  return {
    first,
    end,
    peakDbfs: 20 * Math.log10(peak / 32768),
    fullScaleSamples,
  };
}

export function decodeMovieAudio(movie, destination) {
  ffmpeg(
    [
      "-y",
      "-v",
      "error",
      "-xerror",
      "-i",
      movie,
      "-map",
      "0:a:0",
      "-vn",
      "-c:a",
      "pcm_s16le",
      destination,
    ],
    { capture: true },
  );
  return readPcm16(destination, 2);
}

export function compareMaster(master, decoded) {
  const source = readPcm16(master, 2);
  const totalSamples = source.length / 2;
  const windowSize = Math.round(rate / 4);
  const windows = [];
  for (let start = 0; start < totalSamples; start += windowSize) {
    const end = Math.min(totalSamples, start + windowSize);
    let xx = 0;
    let yy = 0;
    let xy = 0;
    for (let i = start * 2; i < end * 2; i++) {
      const a = source[i];
      const b = decoded[i] ?? 0;
      xx += a ** 2;
      yy += b ** 2;
      xy += a * b;
    }
    windows.push({
      startSample: start,
      endSample: end,
      correlation: xx && yy ? xy / Math.sqrt(xx * yy) : null,
      sourceDbfs: xx
        ? 20 * Math.log10(Math.sqrt(xx / ((end - start) * 2)) / 32768)
        : null,
      decodedDbfs: yy
        ? 20 * Math.log10(Math.sqrt(yy / ((end - start) * 2)) / 32768)
        : null,
    });
  }
  const active = windows.filter(
    ({ sourceDbfs }) => sourceDbfs !== null && sourceDbfs > -50,
  );
  const lost = active.filter(
    ({ correlation, sourceDbfs, decodedDbfs }) =>
      correlation === null ||
      decodedDbfs === null ||
      Math.abs(sourceDbfs - decodedDbfs) > 3 ||
      correlation < 0.95,
  );
  return {
    totalSamples,
    decodedSamples: decoded.length / 2,
    windows: windows.length,
    activeWindows: active.length,
    minCorrelation: Math.min(
      ...active.map(({ correlation }) => correlation ?? 0),
    ),
    lost,
  };
}
