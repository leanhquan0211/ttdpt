export function validateMiniaturePlan(p) {
  const cues = p.scenes.flatMap((s) =>
    s.cues.map((c) => ({
      ...c,
      globalFrom: s.from + c.from,
      globalTo: s.from + c.from + c.duration,
    })),
  );
  const ids = new Map(cues.map((c) => [c.id, c]));
  let next = 0;
  for (const s of p.shots) {
    if (
      s.from !== next ||
      s.to <= s.from ||
      !Number.isInteger(s.from) ||
      !Number.isInteger(s.to)
    )
      throw new Error("Hở hoặc chồng coverage");
    if (s.to - s.from < 150) throw new Error("Cỡ cảnh chưa đủ thời gian xem");
    if (s.cameraFrom > s.from || s.cameraTo < s.to || !s.cameraId)
      throw new Error("Camera reset giữa một chuyển động");
    if (s.cue !== "credits") {
      const cue = ids.get(s.cue);
      if (!cue || s.from < cue.globalFrom || s.to > cue.globalTo)
        throw new Error("Minh họa vượt ý lời bình");
    }
    next = s.to;
  }
  if (next !== p.duration || p.creditsFrom !== cues.at(-1).globalTo)
    throw new Error("Thiếu đoạn kết");
  for (const c of cues) {
    const coverage = p.shots.filter((s) => s.cue === c.id);
    if (
      !coverage.length ||
      coverage[0].from !== c.globalFrom ||
      coverage.at(-1).to !== c.globalTo
    )
      throw new Error("Bỏ sót câu nói");
  }
  return {
    frames: next,
    cues: cues.length,
    actionBeats: p.shots.length,
    cameraTakes: new Set(p.shots.map((s) => s.cameraId)).size,
  };
}
