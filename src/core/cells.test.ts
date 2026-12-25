import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMETERS } from "../constants/parameters";
import type { SketchParameters } from "../types/sketch";
import { forEachVisibleCell } from "./cells";
import { getCellLayout } from "./layout";
import {
  getCycleDurationMs,
  getLoopFrameCount,
  getRecordingTimeMs,
} from "./timeline";

/** ある時刻のマスを、比べやすいように丸めて集める */
function collect(params: SketchParameters, timeMs: number): string[] {
  const cells: string[] = [];
  forEachVisibleCell(params, 800, 800, timeMs, (x, y, radius, _, color) =>
    cells.push(
      `${Math.round(x * 10) + 0},${Math.round(y * 10) + 0},${radius.toFixed(2)},${color}`,
    ),
  );
  return cells.sort();
}

describe("マスの配置", () => {
  it.each([
    ["縦長", 400, 900],
    ["横長", 1600, 500],
    ["正方形", 700, 700],
  ])("%sの画面に、回転中や切り替わり中も収まる", (_, width, height) => {
    let left = Number.POSITIVE_INFINITY;
    let top = Number.POSITIVE_INFINITY;
    let right = Number.NEGATIVE_INFINITY;
    let bottom = Number.NEGATIVE_INFINITY;
    for (const arrangement of ["crystal", "triangle"] as const) {
      const params = {
        ...DEFAULT_PARAMETERS,
        arrangement,
        rowCount: 20,
        figureScale: 1,
        cellScale: 1,
      };
      for (let time = 0; time < getCycleDurationMs(params); time += 170) {
        forEachVisibleCell(params, width, height, time, (x, y, radius) => {
          left = Math.min(left, x - radius);
          top = Math.min(top, y - radius);
          right = Math.max(right, x + radius);
          bottom = Math.max(bottom, y + radius);
        });
      }
    }
    expect(left).toBeGreaterThanOrEqual(-0.01);
    expect(top).toBeGreaterThanOrEqual(-0.01);
    expect(right).toBeLessThanOrEqual(width + 0.01);
    expect(bottom).toBeLessThanOrEqual(height + 0.01);
  });

  it("結晶のマスは重ならず、隣と1の間隔を保つ", () => {
    const { count, x, y } = getCellLayout("crystal", 8);
    for (let a = 0; a < count; a++) {
      for (let b = a + 1; b < count; b++) {
        const distance = Math.hypot(x[a] - x[b], y[a] - y[b]);
        expect(distance).toBeGreaterThan(0.999);
      }
    }
  });
});

describe("時間", () => {
  it("一巡すると、60°回っていても最初の絵に戻る", () => {
    const params = {
      ...DEFAULT_PARAMETERS,
      arrangement: "crystal" as const,
      rowCount: 16,
      figureScale: 0.9137,
    };
    const cycleMs = getCycleDurationMs(params);
    expect(collect(params, cycleMs - 1e-7)).toEqual(collect(params, 0));
  });

  it("録画の枚数は、周期とループ数から決まる", () => {
    expect(getLoopFrameCount(3000, 6)).toBe(1080);
    expect(getLoopFrameCount(1100, 1)).toBe(66);
    expect(getRecordingTimeMs(500, 60)).toBe(1500);
  });
});
