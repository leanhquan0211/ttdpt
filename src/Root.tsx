import { Composition } from "remotion";
import { LiveMiniature, loadMiniature } from "./compositions/LiveMiniature";
import project from "../config/video.json";
import timeline from "../references/timeline.json";

export const Root = () => (
  <Composition
    id={project.composition}
    component={LiveMiniature}
    width={project.width}
    height={project.height}
    fps={project.fps}
    durationInFrames={timeline.duration}
    defaultProps={{ ...timeline, audio: project.master }}
    calculateMetadata={loadMiniature}
  />
);
