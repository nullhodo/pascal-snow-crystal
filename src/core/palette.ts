import type {
  ColorItem,
  Palette,
  SketchParameters,
} from "../types/sketch";
import { hexToRgb, hslToHex, rgbToHsl } from "../utils/color";
import { type RandomSource, shuffle } from "../utils/random";

interface ApplyOptions {
  backgroundHex?: string;
  /** 背景以外の色の順番を混ぜる */
  shouldShuffle?: boolean;
  random?: RandomSource;
}

/** パレットを割り当てる。背景に選んだ色は、マスには使わない */
export function applyPaletteColors(
  params: SketchParameters,
  palettes: readonly Palette[],
  paletteIndex: number,
  {
    backgroundHex,
    shouldShuffle,
    random = Math.random,
  }: ApplyOptions = {},
): SketchParameters {
  const index = palettes[paletteIndex] ? paletteIndex : 0;
  const hexes = [
    ...new Set(palettes[index].colors.map(({ hex }) => hex.toUpperCase())),
  ];
  const requested = backgroundHex?.toUpperCase();
  const background =
    requested && hexes.includes(requested) ? requested : hexes[0];
  let pool = hexes.filter((hex) => hex !== background);
  if (shouldShuffle) pool = shuffle(pool, random);

  // 3色以上残るときだけ、割り切れたマスに専用の色を回す
  const zeroColorHex = pool[pool.length - 1];
  return {
    ...params,
    paletteIndex: index,
    backgroundColorHex: background,
    zeroColorHex,
    residueColorHexes: pool.length >= 3 ? pool.slice(0, -1) : pool,
  };
}

/** パレットと背景色を選び直し、色の順番も混ぜる */
export function applyRandomPalette(
  params: SketchParameters,
  palettes: readonly Palette[],
  random: RandomSource = Math.random,
): SketchParameters {
  const paletteIndex = Math.floor(random() * palettes.length);
  const { colors } = palettes[paletteIndex];
  return applyPaletteColors(params, palettes, paletteIndex, {
    backgroundHex: colors[Math.floor(random() * colors.length)].hex,
    shouldShuffle: true,
    random,
  });
}

/** 1色の色相・彩度・明度をずらして、まとまりのある6色を作る */
export function generateGradientPalette(
  seedHex: string,
  hueSpread: number,
): Palette {
  const [hue, saturation, lightness] = rgbToHsl(...hexToRgb(seedHex));
  const variations: [string, number, number, number][] = [
    ["背景", hue - hueSpread * 0.8, saturation * 0.7, 12],
    ["主色", hue, saturation, Math.max(50, Math.min(75, lightness))],
    ["淡色", hue + hueSpread * 0.4, saturation * 0.7, 88],
    ["濃色", hue - hueSpread * 0.5, saturation, 42],
    ["中間色", hue + hueSpread, saturation * 0.85, 66],
    ["暗色", hue + hueSpread * 0.6, saturation * 0.6, 26],
  ];
  const colors: ColorItem[] = variations.map(([name, ...hsl]) => {
    const hex = hslToHex(...hsl);
    return { name, hex, rgb: hexToRgb(hex) };
  });
  return {
    title: `1色から生成 ${seedHex.toUpperCase()}`,
    comment: "選んだ色から作ったパレット",
    colors,
    isCustomGradient: true,
  };
}

/** 生成したパレットを末尾に1つだけ持つ */
export function upsertCustomPalette(
  palettes: readonly Palette[],
  palette: Palette,
): Palette[] {
  return [...palettes.filter((item) => !item.isCustomGradient), palette];
}

/** パレットの色を等幅の帯で並べた、CSSのグラデーションを作る */
export function getPaletteBands(palette: Palette): string {
  const count = palette.colors.length;
  const stops = palette.colors.map(
    ({ hex }, index) =>
      `${hex} ${(index / count) * 100}% ${((index + 1) / count) * 100}%`,
  );
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}
