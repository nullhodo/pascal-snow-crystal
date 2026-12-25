import { describe, expect, it } from "vitest";
import { ALL_CONTROLS, ALL_TARGET_KEYS } from "../constants/controls";
import { PALETTES } from "../constants/palettes";
import { DEFAULT_PARAMETERS } from "../constants/parameters";
import { createSeededRandom } from "../utils/random";
import {
  buildConfigFile,
  buildFilenameBase,
  parseConfigFile,
  resolveExportSize,
} from "./config";
import {
  applyPaletteColors,
  applyRandomPalette,
  generateGradientPalette,
} from "./palette";
import { randomizeParameters } from "./randomizer";

const allTargets = Object.fromEntries(
  ALL_TARGET_KEYS.map((key) => [key, true]),
);

describe("書き出し", () => {
  it.each([
    [390, 844],
    [1920, 1080],
    [600, 600],
  ])("%i x %i の縦横比を保ち、短辺が1980px以上になる", (width, height) => {
    const size = resolveExportSize("auto", width, height);
    expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(1980);
    expect(size.width / size.height).toBeCloseTo(width / height, 2);
  });

  it("ファイル名に日時とサイズが入る", () => {
    const date = new Date(2025, 11, 30, 10, 24, 9);
    expect(buildFilenameBase(2880, 3840, date)).toBe(
      "pascal-snow-crystal_2025_1230_102409_2880x3840",
    );
  });
});

describe("配色", () => {
  const palettes = [...PALETTES, generateGradientPalette("#F2545B", 30)];

  it("背景色をマスに使わない", () => {
    const random = createSeededRandom(1);
    palettes.forEach((palette, index) => {
      const results = palette.colors.map(({ hex }) =>
        applyPaletteColors(DEFAULT_PARAMETERS, palettes, index, {
          backgroundHex: hex,
        }),
      );
      results.push(
        applyRandomPalette(DEFAULT_PARAMETERS, [palette], random),
      );
      for (const params of results) {
        expect(params.residueColorHexes.length).toBeGreaterThan(0);
        expect([
          params.zeroColorHex,
          ...params.residueColorHexes,
        ]).not.toContain(params.backgroundColorHex);
      }
    });
  });

  it("初期値は最初のパレットの割り当てと同じ", () => {
    expect(applyPaletteColors(DEFAULT_PARAMETERS, PALETTES, 0)).toEqual(
      DEFAULT_PARAMETERS,
    );
  });
});

describe("ランダムと設定ファイル", () => {
  it("ランダムにした値は範囲内で、JSONに保存して元に戻せる", () => {
    const random = createSeededRandom(7);
    for (let trial = 0; trial < 100; trial++) {
      const params = randomizeParameters(
        DEFAULT_PARAMETERS,
        allTargets,
        PALETTES,
        random,
      );
      for (const control of ALL_CONTROLS) {
        if (control.kind !== "slider") continue;
        expect(params[control.key]).toBeGreaterThanOrEqual(control.min);
        expect(params[control.key]).toBeLessThanOrEqual(control.max);
      }
      const file = buildConfigFile(params, 1234.5, "", 800, 600);
      const loaded = parseConfigFile(JSON.stringify(file));
      expect(loaded?.parameters).toEqual(params);
      expect(loaded?.timeMs).toBe(1234.5);
    }
  });

  it("対象から外した項目は変わらない", () => {
    expect(randomizeParameters(DEFAULT_PARAMETERS, {}, PALETTES)).toEqual(
      DEFAULT_PARAMETERS,
    );
  });

  it("足りない値や壊れた値を初期値で補う", () => {
    const text = JSON.stringify({
      parameters: { rowCount: 9999, cellShape: "star", waveWidth: "a" },
    });
    expect(parseConfigFile(text)?.parameters).toEqual({
      ...DEFAULT_PARAMETERS,
      rowCount: 96,
    });
    expect(parseConfigFile("{}")).toBeNull();
    expect(parseConfigFile("壊れた文字列")).toBeNull();
  });
});
