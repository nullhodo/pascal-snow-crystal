import {
  DEBUG_NUMBER_MIN_SPACING,
  NUMBER_FONT_FAMILY,
} from "../constants/parameters";
import type { SketchParameters } from "../types/sketch";
import type { CellPainter } from "./cellPainter";
import {
  forEachVisibleCell,
  getCellSpacing,
  getFigureAngle,
} from "./cells";
import { drawGrain } from "./grain";
import { forEachNumber } from "./numbers";

/** マスに数字を書く */
function drawNumbers(
  context: CanvasRenderingContext2D,
  params: SketchParameters,
  width: number,
  height: number,
  timeMs: number,
): void {
  context.save();
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  let lastFontSize = 0;
  forEachNumber(
    params,
    width,
    height,
    timeMs,
    (x, y, text, fontSize, color) => {
      if (fontSize !== lastFontSize) {
        context.font = `700 ${fontSize}px ${NUMBER_FONT_FAMILY}`;
        lastFontSize = fontSize;
      }
      context.fillStyle = color;
      context.fillText(text, x, y);
    },
  );
  context.restore();
}

/** 作品を1枚描く。同じ引数なら、いつも同じ絵になる */
export function renderArtwork(
  context: CanvasRenderingContext2D,
  painter: CellPainter,
  params: SketchParameters,
  width: number,
  height: number,
  pixelScale: number,
  timeMs: number,
): void {
  context.fillStyle = params.backgroundColorHex;
  context.fillRect(0, 0, width, height);
  context.drawImage(
    painter.paint(params, width, height, pixelScale, timeMs),
    0,
    0,
    width,
    height,
  );
  if (params.numberMode !== "none") {
    drawNumbers(context, params, width, height, timeMs);
  }
  if (params.grainEnabled) {
    drawGrain(context, width, height, params.grainIntensity);
  }
}

/** 三角形1枚ぶんの輪郭と、余りの数字を重ねる */
export function renderDebug(
  context: CanvasRenderingContext2D,
  params: SketchParameters,
  width: number,
  height: number,
  timeMs: number,
): void {
  const spacing = getCellSpacing(params, width, height);
  const angle = getFigureAngle(params, timeMs);
  const isCrystal = params.arrangement === "crystal";
  const reach = params.rowCount - 1;

  context.save();
  context.translate(width / 2, height / 2);
  context.lineJoin = "round";

  const outline = new Path2D();
  if (isCrystal) {
    for (let sector = 0; sector < 6; sector++) {
      const direction = angle + (sector * Math.PI) / 3 - Math.PI / 2;
      const next = direction + Math.PI / 3;
      outline.moveTo(0, 0);
      outline.lineTo(
        Math.cos(direction) * reach * spacing,
        Math.sin(direction) * reach * spacing,
      );
      outline.lineTo(
        Math.cos(next) * reach * spacing,
        Math.sin(next) * reach * spacing,
      );
    }
  } else {
    const halfHeight = (reach * Math.sqrt(3) * spacing) / 4;
    outline.moveTo(0, -halfHeight);
    outline.lineTo((reach * spacing) / 2, halfHeight);
    outline.lineTo((-reach * spacing) / 2, halfHeight);
    outline.closePath();
  }
  context.strokeStyle = "#000";
  context.lineWidth = 4;
  context.stroke(outline);
  context.strokeStyle = "#fff";
  context.lineWidth = 1.5;
  context.stroke(outline);

  context.restore();

  // 作品の数字と重なるときは書かない
  if (params.numberMode !== "none") return;
  if (spacing < DEBUG_NUMBER_MIN_SPACING) return;
  context.save();
  context.font = `700 ${Math.min(16, spacing * 0.5)}px sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  context.strokeStyle = "#000";
  context.fillStyle = "#fff";
  context.lineWidth = 3;
  forEachVisibleCell(
    params,
    width,
    height,
    timeMs,
    (x, y, _radius, _angle, _colorIndex, residue) => {
      context.strokeText(String(residue), x, y);
      context.fillText(String(residue), x, y);
    },
  );
  context.restore();
}
