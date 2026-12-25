import { ALL_CONTROLS } from "../constants/controls";
import {
  AUTO_EXPORT_DIMENSION,
  DEFAULT_PARAMETERS,
  type HiResPreset,
  MIN_EXPORT_DIMENSION,
  SKETCH_TITLE,
} from "../constants/parameters";
import type {
  RandomTargets,
  SketchConfigFile,
  SketchParameters,
} from "../types/sketch";
import { getFormattedDate } from "../utils/date";
import { clamp } from "../utils/math";

const HEX_PATTERN = /^#[0-9A-F]{6}$/i;

/** 書き出すサイズを決める。短辺は必ず1980px以上になる */
export function resolveExportSize(
  preset: HiResPreset,
  canvasWidth: number,
  canvasHeight: number,
): { width: number; height: number } {
  const [baseWidth, baseHeight] =
    preset === "auto"
      ? [canvasWidth, canvasHeight]
      : preset.split("x").map(Number);
  const target =
    preset === "auto" ? AUTO_EXPORT_DIMENSION : MIN_EXPORT_DIMENSION;
  const scale = Math.max(1, target / Math.min(baseWidth, baseHeight));
  return {
    width: Math.round(baseWidth * scale),
    height: Math.round(baseHeight * scale),
  };
}

/** 書き出しファイル名の、拡張子より前を作る */
export function buildFilenameBase(
  width: number,
  height: number,
  date = new Date(),
): string {
  return `${SKETCH_TITLE}_${getFormattedDate(date)}_${width}x${height}`;
}

/** 絵を再現するのに必要な値をまとめる */
export function buildConfigFile(
  parameters: SketchParameters,
  timeMs: number,
  paletteTitle: string,
  width: number,
  height: number,
  randomTargets?: RandomTargets,
): SketchConfigFile {
  return {
    sketchTitle: SKETCH_TITLE,
    exportedAt: getFormattedDate(),
    resolution: { width, height },
    paletteTitle,
    timeMs,
    parameters,
    randomTargets,
  };
}

/** 読み込んだ値を確かめ、足りないものや壊れたものを初期値で補う */
function sanitizeParameters(
  source: Record<string, unknown>,
): SketchParameters {
  const result: Record<string, unknown> = { ...DEFAULT_PARAMETERS };
  for (const control of ALL_CONTROLS) {
    const value = source[control.key];
    if (control.kind === "choice") {
      if (control.options.some((option) => option.value === value)) {
        result[control.key] = value;
      }
    } else if (typeof value === "number" && Number.isFinite(value)) {
      const limited = clamp(value, control.min, control.max);
      result[control.key] =
        control.step >= 1 ? Math.round(limited) : limited;
    }
  }
  const isHex = (value: unknown) =>
    typeof value === "string" && HEX_PATTERN.test(value);
  for (const key of ["backgroundColorHex", "zeroColorHex"]) {
    if (isHex(source[key])) result[key] = source[key];
  }
  const residueColors = source.residueColorHexes;
  if (
    Array.isArray(residueColors) &&
    residueColors.length > 0 &&
    residueColors.every(isHex)
  ) {
    result.residueColorHexes = residueColors;
  }
  if (typeof source.grainEnabled === "boolean") {
    result.grainEnabled = source.grainEnabled;
  }
  if (typeof source.grainIntensity === "number") {
    result.grainIntensity = clamp(source.grainIntensity, 0, 1);
  }
  if (Number.isInteger(source.paletteIndex)) {
    result.paletteIndex = Math.max(0, source.paletteIndex as number);
  }
  return result as unknown as SketchParameters;
}

interface LoadedConfig {
  parameters: SketchParameters;
  timeMs: number;
  randomTargets: RandomTargets;
}

/** 保存したJSONを読む。このスケッチのものでなければ null を返す */
export function parseConfigFile(jsonText: string): LoadedConfig | null {
  try {
    const file = JSON.parse(jsonText) as Partial<SketchConfigFile> | null;
    if (!file?.parameters || typeof file.parameters !== "object") {
      return null;
    }
    return {
      parameters: sanitizeParameters({ ...file.parameters }),
      timeMs: Number.isFinite(file.timeMs) ? Number(file.timeMs) : 0,
      randomTargets: file.randomTargets ?? {},
    };
  } catch {
    return null;
  }
}
