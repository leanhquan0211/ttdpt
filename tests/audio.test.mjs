import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { parsePcm16 } from "../scripts/audio-diagnostics.mjs";

function wav({ channels = 2, rate = 48000, truncated = false } = {}) {
  const b = Buffer.alloc(52);
  b.write("RIFF");
  b.writeUInt32LE(44, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(channels, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * channels * 2, 28);
  b.writeUInt16LE(channels * 2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(8, 40);
  b.writeInt16LE(1024, 44);
  return truncated ? b.subarray(0, 50) : b;
}
test("Đọc đúng PCM và chặn WAV thiếu mẫu hoặc sai định dạng", () => {
  assert.equal(parsePcm16(wav(), 2)[0], 1024);
  assert.throws(() => parsePcm16(wav({ truncated: true }), 2), /RIFF/);
  assert.throws(() => parsePcm16(wav({ rate: 24000 }), 2), /48 kHz/);
  assert.throws(() => parsePcm16(wav({ channels: 1 }), 2), /2 kênh/);
});
test("Tài nguyên lời bình nguồn khớp hồ sơ đã duyệt", () => {
  const v = JSON.parse(readFileSync("references/voice.json", "utf8"));
  assert.equal(
    createHash("sha256").update(readFileSync(v.asset)).digest("hex"),
    v.assetSha256,
  );
  assert.equal(v.samplesPerChannel, 19316000);
});
