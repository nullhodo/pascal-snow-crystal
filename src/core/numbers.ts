import { MIN_NUMBER_FONT_SIZE } from "../constants/parameters";
import type { SketchParameters } from "../types/sketch";
import { pickReadableColor } from "../utils/color";
import { forEachVisibleCell } from "./cells";
import { getValueTexts } from "./pascal";

/** 数字の高さの上限 ÷ マスの半径 */
const FONT_SIZE_RATIO = 1.05;
/** 数字を並べてよい幅 ÷ マスの半径 */
const TEXT_WIDTH_RATIO = 1.45;
/** 数字1文字の幅 ÷ 文字の大きさ */
const DIGIT_WIDTH_RATIO = 0.62;
/** 文字の中心から、下の線までの距離 ÷ 文字の大きさ */
const BASELINE_RATIO = 0.36;
/** 文字の大きさをそろえる刻み (px) */
const FONT_SIZE_STEP = 0.25;
const MIN_CONTRAST = 3;
/** 余り0のマスがこれより大きければ、数字の下地とみなす */
const ZERO_BACKING_SCALE = 0.4;

/** y は文字の下の線の位置 */
type NumberVisitor = (
  x: number,
  y: number,
  text: string,
  fontSize: number,
  color: string,
) => void;

/** 余りの色ごとに、読みやすい数字の色を決める */
function getNumberColors(params: SketchParameters): string[] {
  const background = params.backgroundColorHex;
  const zeroColor =
    params.zeroCellScale >= ZERO_BACKING_SCALE
      ? pickReadableColor(background, params.zeroColorHex, MIN_CONTRAST)
      : pickReadableColor(params.zeroColorHex, background, MIN_CONTRAST);
  return [
    zeroColor,
    ...params.residueColorHexes.map((hex) =>
      pickReadableColor(background, hex, MIN_CONTRAST),
    ),
  ];
}

/** マスに書く数字を、位置・大きさ・色とともに順に渡す */
export function forEachNumber(
  params: SketchParameters,
  width: number,
  height: number,
  timeMs: number,
  visit: NumberVisitor,
): void {
  if (params.numberMode === "none") return;
  const texts =
    params.numberMode === "value" ? getValueTexts(params.rowCount) : null;
  const colors = getNumberColors(params);
  forEachVisibleCell(
    params,
    width,
    height,
    timeMs,
    (
      x,
      y,
      radius,
      _angle,
      colorIndex,
      residue,
      baseRadius,
      tableIndex,
    ) => {
      const text = texts ? texts[tableIndex] : String(residue);
      const room = residue === 0 ? baseRadius : radius;
      const fitted =
        room *
        Math.min(
          FONT_SIZE_RATIO,
          TEXT_WIDTH_RATIO / (DIGIT_WIDTH_RATIO * text.length),
        );
      const fontSize =
        Math.floor(fitted / FONT_SIZE_STEP) * FONT_SIZE_STEP;
      if (fontSize < MIN_NUMBER_FONT_SIZE) return;
      visit(
        x,
        y + fontSize * BASELINE_RATIO,
        text,
        fontSize,
        colors[colorIndex],
      );
    },
  );
}
