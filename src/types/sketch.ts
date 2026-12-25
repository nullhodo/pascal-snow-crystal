export type Rgb = [number, number, number];

export interface ColorItem {
  name: string;
  hex: string;
  rgb: Rgb;
}

export interface Palette {
  title: string;
  comment: string;
  colors: ColorItem[];
  isCustomGradient?: boolean;
}

/** crystal: 三角形を6枚つなげた六角形 / triangle: 三角形1枚 */
export type Arrangement = "crystal" | "triangle";
export type CellShape = "hexagon" | "circle";
/** value: 二項係数そのもの / residue: 割った余り */
export type NumberMode = "none" | "value" | "residue";

/** JSONに保存し、元に戻す・やり直すの対象になる値 */
export interface SketchParameters {
  paletteIndex: number;
  backgroundColorHex: string;
  zeroColorHex: string;
  /** 余り1から順に使う色。足りなければ先頭に戻る */
  residueColorHexes: string[];

  arrangement: Arrangement;
  rowCount: number;
  figureScale: number;

  startModulus: number;
  modulusCount: number;

  cellShape: CellShape;
  numberMode: NumberMode;
  cellScale: number;
  residueSizeContrast: number;
  zeroCellScale: number;

  stageDurationMs: number;
  holdRatio: number;
  waveWidth: number;
  waveTwist: number;
  waveRoughness: number;
  rotationSteps: number;

  grainEnabled: boolean;
  grainIntensity: number;
  randomSeedValue: number;
}

export type NumericParamKey = {
  [K in keyof SketchParameters]: SketchParameters[K] extends number
    ? K
    : never;
}[keyof SketchParameters];

export type ChoiceParamKey = "arrangement" | "cellShape" | "numberMode";
export type ControlKey = NumericParamKey | ChoiceParamKey;
export type RandomTargetKey = ControlKey | "paletteColors";
export type RandomTargets = Partial<Record<RandomTargetKey, boolean>>;

export interface SketchConfigFile {
  sketchTitle: string;
  exportedAt: string;
  resolution: { width: number; height: number };
  paletteTitle: string;
  timeMs: number;
  parameters: SketchParameters;
  randomTargets?: RandomTargets;
}
