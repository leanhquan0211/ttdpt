import type { WebGLRenderer, Scene, PerspectiveCamera } from "three";
export type MiniatureShot = {
  id: string;
  chapter: number;
  cue: string;
  from: number;
  to: number;
  subject: string;
  action: string;
  move: string;
  angle: number;
  narration: string;
  transition: string;
  cameraFrom: number;
  cameraTo: number;
  cameraMove: string;
  cameraId: string;
};
export function createWorld(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  width: number,
  height: number,
): {
  update(
    frame: number,
    fps: number,
    shot: MiniatureShot,
  ): {
    frame: number;
    shot: string;
    focus: number[];
    span: number;
    drawCalls: number;
  };
  dispose(): void;
};
