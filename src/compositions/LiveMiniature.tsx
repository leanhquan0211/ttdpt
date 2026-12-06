import { useEffect, useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  useDelayRender,
  Interactive,
} from "remotion";
import type { CalculateMetadataFunction } from "remotion";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { PerspectiveCamera, Scene } from "three";
import { createWorld } from "../scenes/miniature/world.mjs";
import type { MiniatureShot } from "../scenes/miniature/world.mjs";
import type { FilmProps } from "../types";
import project from "../../config/video.json";
import { bodyFont } from "../styles/fonts";

export type MiniatureProps = FilmProps & { shots: MiniatureShot[] };
export const loadMiniature: CalculateMetadataFunction<MiniatureProps> = async ({
  props,
  abortSignal,
}) => {
  if (props.shots.length) return { durationInFrames: props.duration };
  const r = await fetch(staticFile("miniature/props.json"), {
    signal: abortSignal,
  });
  if (!r.ok) throw new Error("Chạy npm run assets");
  const p = (await r.json()) as MiniatureProps;
  return { props: p, durationInFrames: p.duration };
};
function MiniatureEngine({ shots }: { shots: MiniatureShot[] }) {
  const f = useCurrentFrame(),
    { fps, width, height } = useVideoConfig(),
    { gl, camera } = useThree();
  const engine = useRef<ReturnType<typeof createWorld> | null>(null);
  const hold = useRef<number | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  useLayoutEffect(() => {
    hold.current = delayRender(`Dựng thế giới thu nhỏ frame ${f}`);
    return () => {
      if (hold.current !== null) continueRender(hold.current);
    };
  }, [f, delayRender, continueRender]);
  useEffect(() => {
    let cancelled = false;
    document.fonts.ready
      .then(() => {
        if (cancelled) return;
        if (!(camera instanceof PerspectiveCamera))
          throw new Error("Cần perspective camera");
        engine.current = createWorld(gl, new Scene(), camera, width, height);
      })
      .catch(cancelRender);
    return () => {
      cancelled = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [gl, camera, width, height, cancelRender]);
  useEffect(() => {
    let cancelled = false;
    document.fonts.ready
      .then(() => {
        if (cancelled || !engine.current) return;
        const shot = shots.find((s) => f >= s.from && f < s.to);
        if (!shot) throw new Error(`Thiếu coverage frame ${f}`);
        const result = engine.current.update(f, fps, shot);
        // Persistable coverage proof is recorded by the renderer, separately from visual review.
        console.log("MINIATURE_FRAME:" + JSON.stringify(result));
        if (hold.current !== null) {
          continueRender(hold.current);
          hold.current = null;
        }
      })
      .catch(cancelRender);
    return () => {
      cancelled = true;
    };
  }, [f, fps, shots, continueRender, cancelRender]);
  return null;
}
function MiniatureCaptions({ captions }: { captions: FilmProps["captions"] }) {
  const f = useCurrentFrame(),
    { fps } = useVideoConfig();
  const c = captions.find(
    (c, i) =>
      f >= c.from &&
      f <
        Math.min(
          Math.max(
            c.to + Math.round(0.6 * fps),
            c.from + Math.round(1.8 * fps),
          ),
          captions[i + 1]?.from ?? Infinity,
        ),
  );
  return c ? (
    <div
      style={{
        position: "absolute",
        left: 100,
        right: 100,
        bottom: 29,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          padding: "10px 24px",
          background: "#102836EA",
          color: "#fff8e7",
          fontSize: 31,
          lineHeight: "44px",
          textAlign: "center",
          borderRadius: 6,
          boxShadow: "0 3px 18px #07151d55",
        }}
      >
        {c.lines.map((s, i) => (
          <div key={i}>{s}</div>
        ))}
      </div>
    </div>
  ) : null;
}
function Credits() {
  const f = useCurrentFrame(),
    { fps } = useVideoConfig();
  const page = Math.min(2, Math.floor(f / (8 * fps)));
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        background: "#0b202c88",
      }}
    >
      {page === 0 ? (
        <div style={{ textAlign: "center", color: "#fff4dc" }}>
          <Interactive.H1 name="Tên phim" style={{ fontSize: 66, margin: 0 }}>
            {project.title}
          </Interactive.H1>
          <p style={{ fontSize: 34 }}>{project.credits.project}</p>
          <p style={{ fontSize: 30 }}>{project.credits.institution}</p>
        </div>
      ) : page === 1 ? (
        <div
          style={{
            color: "#fff4dc",
            fontSize: 35,
            lineHeight: 1.8,
            textAlign: "center",
          }}
        >
          <b>{project.credits.group}</b>
          {project.credits.members.map((member) => (
            <div key={member}>{member}</div>
          ))}
        </div>
      ) : (
        <div
          style={{
            color: "#fff4dc",
            fontSize: 29,
            lineHeight: 1.8,
            textAlign: "center",
          }}
        >
          <b>HÌNH ẢNH THU NHỎ · DỰNG BẰNG MÃ</b>
          <div>Three.js · Remotion · Phong cách Lemo Tilt-Shift Miniature</div>
          <div>{project.credits.voice}</div>
          <div>Nhạc và hiệu ứng: sáng tác bằng mã</div>
          <div>Font: Be Vietnam Pro · SIL OFL</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
export function LiveMiniature({
  shots,
  captions,
  duration,
  creditsFrom,
  audio,
}: MiniatureProps) {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ fontFamily: bodyFont, background: "#8ea9a4" }}>
      <ThreeCanvas
        width={width}
        height={height}
        frameloop="never"
        dpr={1}
        camera={{ fov: 28, near: 0.1, far: 500, position: [15, 30, 25] }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
      >
        <MiniatureEngine shots={shots} />
      </ThreeCanvas>
      <MiniatureCaptions captions={captions} />
      <Sequence
        from={creditsFrom}
        durationInFrames={duration - creditsFrom}
        name="Nhóm 6 · nguồn và công nghệ"
      >
        <Credits />
      </Sequence>
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
}
