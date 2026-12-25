import type { SketchParameters } from "../types/sketch";

/** 書き出しファイル名とJSONに使うスケッチ名 */
export const SKETCH_TITLE = "pascal-snow-crystal";

export const FRAME_RATE = 60;
export const VIDEO_BITRATE = 24_000_000;
/** 符号化待ちがこの枚数を超えたら、描画を待たせる */
export const MAX_ENCODE_QUEUE = 20;

export const MIN_EXPORT_DIMENSION = 1980;
export const AUTO_EXPORT_DIMENSION = 2160;
export const JPEG_QUALITY = 0.96;

export const UI_IDLE_TIMEOUT_MS = 12000;
export const MAX_HISTORY_DEPTH = 50;

/** デバッグ表示で余りの数字を書く、マスの間隔の下限 (px) */
export const DEBUG_NUMBER_MIN_SPACING = 17;

/** 数字の書体。操作パネルと同じものを使う */
export const NUMBER_FONT_FAMILY = '"Zen Maru Gothic", sans-serif';
/** これより小さくなる数字は、読めないので書かない (px) */
export const MIN_NUMBER_FONT_SIZE = 4;

export const DEFAULT_PARAMETERS: SketchParameters = {
  paletteIndex: 0,
  backgroundColorHex: "#10182B",
  zeroColorHex: "#34476E",
  residueColorHexes: ["#F4F1EA", "#F2545B", "#8FC9E8", "#F6B65A"],

  arrangement: "triangle",
  rowCount: 64,
  figureScale: 0.92,

  startModulus: 2,
  modulusCount: 6,

  cellShape: "hexagon",
  numberMode: "none",
  cellScale: 0.92,
  residueSizeContrast: 0.35,
  zeroCellScale: 0.18,

  stageDurationMs: 3000,
  holdRatio: 0.3,
  waveWidth: 0.35,
  waveTwist: 0.25,
  waveRoughness: 0.15,
  rotationSteps: 1,

  grainEnabled: true,
  grainIntensity: 0.12,
  randomSeedValue: 1654,
};

export const HIRES_PRESETS = [
  { value: "auto", label: "画面と同じ縦横比" },
  { value: "2880x3840", label: "2880 × 3840" },
  { value: "3840x2880", label: "3840 × 2880" },
  { value: "2880x2880", label: "2880 × 2880" },
  { value: "3840x2160", label: "3840 × 2160" },
] as const;

export type HiResPreset = (typeof HIRES_PRESETS)[number]["value"];
