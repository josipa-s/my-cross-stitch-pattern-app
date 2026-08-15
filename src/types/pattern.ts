export type Rgb = [number, number, number];

export interface PatternColor {
  id: number;
  symbol: string;
  rgb: Rgb;
  dmc?: {
    code: string;
    name: string;
    rgb: Rgb;
  };
  stitches: number;
}

export interface Pattern {
  version: number;
  width: number;
  height: number;
  source: { width: number; height: number };
  settings: { colors: number; palette: string };
  palette: PatternColor[];
  grid: number[][];
}
