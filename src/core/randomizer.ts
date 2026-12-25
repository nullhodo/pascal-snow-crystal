import { ALL_CONTROLS } from "../constants/controls";
import type {
  Palette,
  RandomTargets,
  SketchParameters,
} from "../types/sketch";
import type { RandomSource } from "../utils/random";
import { applyRandomPalette } from "./palette";

/** 目盛りの刻みから、残す小数の桁数を求める */
const countDecimals = (step: number) =>
  (String(step).split(".")[1] ?? "").length;

/** 選ばれている項目だけをランダムに変える */
export function randomizeParameters(
  params: SketchParameters,
  targets: RandomTargets,
  palettes: readonly Palette[],
  random: RandomSource = Math.random,
): SketchParameters {
  const patch: Record<string, number | string> = {};
  for (const control of ALL_CONTROLS) {
    if (!targets[control.key]) continue;
    if (control.kind === "choice") {
      const index = Math.floor(random() * control.options.length);
      patch[control.key] = control.options[index].value;
      continue;
    }
    const [min, max] = control.randomRange;
    const stepCount = Math.round((max - min) / control.step);
    const value =
      min + Math.floor(random() * (stepCount + 1)) * control.step;
    patch[control.key] = Number(
      value.toFixed(countDecimals(control.step)),
    );
  }
  const next = { ...params, ...patch } as SketchParameters;
  return targets.paletteColors
    ? applyRandomPalette(next, palettes, random)
    : next;
}
