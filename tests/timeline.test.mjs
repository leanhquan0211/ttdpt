import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateMiniaturePlan } from "../scripts/miniature-spec.mjs";
const p = JSON.parse(readFileSync("references/timeline.json", "utf8"));

test("Timeline đã duyệt phủ kín 68 câu và kết phim, giữ camera xuyên mệnh đề", () => {
  const q = validateMiniaturePlan(p);
  assert.equal(q.cues, 68);
  assert.equal(q.frames, 24145);
  assert.equal(q.cameraTakes, 95);
  assert.equal(q.actionBeats, 98);
  assert.equal(p.captions.length, q.cues);
});
test("Chặn hở hình, cảnh quá ngắn, sai ý lời bình và reset camera", () => {
  const gap = structuredClone(p);
  gap.shots[1].from++;
  assert.throws(() => validateMiniaturePlan(gap), /Hở/);
  const rush = structuredClone(p);
  rush.shots[0].to = 90;
  rush.shots[1].from = 90;
  assert.throws(() => validateMiniaturePlan(rush), /thời gian/);
  const wrong = structuredClone(p);
  wrong.shots[0].cue = "khong-ton-tai";
  assert.throws(() => validateMiniaturePlan(wrong), /vượt ý/);
  const reset = structuredClone(p);
  reset.shots[0].cameraFrom = 1;
  assert.throws(() => validateMiniaturePlan(reset), /reset/);
});
test("Phụ đề tiếng Việt đúng thứ tự, nằm trong câu và không đè câu kế tiếp", () => {
  for (const [i, c] of p.captions.entries()) {
    const cue = p.scenes
      .flatMap((s) =>
        s.cues.map((c) => ({
          ...c,
          globalFrom: s.from + c.from,
          globalTo: s.from + c.from + c.duration,
        })),
      )
      .find((q) => q.id === c.id);
    assert.ok(cue);
    assert.ok(c.lines.join(" ").trim());
    assert.ok(c.from >= cue.globalFrom && c.to <= cue.globalTo);
    assert.ok(
      c.from < c.to && c.to <= (p.captions[i + 1]?.from ?? p.creditsFrom),
    );
  }
});
