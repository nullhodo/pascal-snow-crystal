import type { Rgb } from "../types/sketch";
import { clamp } from "./math";

/**
 * Converts `#RRGGBB` into `[r, g, b]` (0..255). Invalid channels become 0.
 */
export function hexToRgb(hexString: string): Rgb {
  const cleanHex = String(hexString || "#ffffff").replace("#", "");
  const red = Number.parseInt(cleanHex.substring(0, 2), 16) || 0;
  const green = Number.parseInt(cleanHex.substring(2, 4), 16) || 0;
  const blue = Number.parseInt(cleanHex.substring(4, 6), 16) || 0;
  return [red, green, blue];
}

/**
 * Converts 0..255 RGB channels into an upper-case `#RRGGBB` string.
 */
function rgbToHex(red: number, green: number, blue: number): string {
  const toHexPair = (value: number) =>
    Math.round(clamp(value, 0, 255))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHexPair(red)}${toHexPair(green)}${toHexPair(blue)}`;
}

/**
 * Converts RGB (0..255) into HSL (hue 0..360, saturation / lightness 0..100).
 */
export function rgbToHsl(
  redByte: number,
  greenByte: number,
  blueByte: number,
): [number, number, number] {
  const red = redByte / 255;
  const green = greenByte / 255;
  const blue = blueByte / 255;
  const maxVal = Math.max(red, green, blue);
  const minVal = Math.min(red, green, blue);
  let hue = 0;
  let saturation = 0;
  const lightness = (maxVal + minVal) / 2;

  if (maxVal !== minVal) {
    const delta = maxVal - minVal;
    saturation =
      lightness > 0.5
        ? delta / (2 - maxVal - minVal)
        : delta / (maxVal + minVal);
    if (maxVal === red) {
      hue = (green - blue) / delta + (green < blue ? 6 : 0);
    } else if (maxVal === green) {
      hue = (blue - red) / delta + 2;
    } else {
      hue = (red - green) / delta + 4;
    }
    hue /= 6;
  }
  return [hue * 360, saturation * 100, lightness * 100];
}

/**
 * Converts HSL (hue 0..360, saturation / lightness 0..100) into `#RRGGBB`.
 */
export function hslToHex(
  hueDegrees: number,
  saturationPercent: number,
  lightnessPercent: number,
): string {
  const hue = (((hueDegrees % 360) + 360) % 360) / 360;
  const saturation = clamp(saturationPercent, 0, 100) / 100;
  const lightness = clamp(lightnessPercent, 0, 100) / 100;

  if (saturation === 0) {
    const gray = lightness * 255;
    return rgbToHex(gray, gray, gray);
  }

  const hueToChannel = (p: number, q: number, t: number) => {
    let wrapped = t;
    if (wrapped < 0) wrapped += 1;
    if (wrapped > 1) wrapped -= 1;
    if (wrapped < 1 / 6) return p + (q - p) * 6 * wrapped;
    if (wrapped < 1 / 2) return q;
    if (wrapped < 2 / 3) return p + (q - p) * (2 / 3 - wrapped) * 6;
    return p;
  };
  const q =
    lightness < 0.5
      ? lightness * (1 + saturation)
      : lightness + saturation - lightness * saturation;
  const p = 2 * lightness - q;
  return rgbToHex(
    hueToChannel(p, q, hue + 1 / 3) * 255,
    hueToChannel(p, q, hue) * 255,
    hueToChannel(p, q, hue - 1 / 3) * 255,
  );
}
