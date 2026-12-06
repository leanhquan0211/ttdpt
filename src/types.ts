export type Caption = { id: string; lines: string[]; from: number; to: number };
export type Cue = {
  id: string;
  displayText: string;
  from: number;
  duration: number;
};
export type Chapter = {
  id: string;
  title: string;
  from: number;
  duration: number;
  cues: Cue[];
};
export type FilmProps = {
  scenes: Chapter[];
  captions: Caption[];
  duration: number;
  creditsFrom: number;
  audio: string;
};
