import type { SketchParameters } from "../types/sketch";
import { clamp } from "../utils/math";
import {
  CELL_CIRCUMRADIUS,
  type CellLayout,
  getCellLayout,
} from "./layout";
import { getResidueTable } from "./pascal";
import { getStageState } from "./timeline";

/** 六角形の内接円の半径 ÷ 外接円の半径 */
export const CIRCLE_RATIO = Math.sqrt(3) / 2;
/** これより小さいマスは描かない (px) */
export const MIN_VISIBLE_RADIUS = 0.05;

/** colorIndex は、余り0なら0、余りrなら 1 から色数までの番号 */
type CellVisitor = (
  x: number,
  y: number,
  radius: number,
  angle: number,
  colorIndex: number,
  residue: number,
  /** 余りによる大小を除いた、マス本来の半径 */
  baseRadius: number,
  /** 余りの表での位置 */
  tableIndex: number,
) => void;

/** シードとマスの番号から、0以上1未満の値を決める */
function hashCell(seed: number, index: number): number {
  let state =
    Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(seed + 1, 0x85ebca6b);
  state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d);
  state = Math.imul(state ^ (state >>> 12), 0x297a2d39);
  return ((state ^ (state >>> 15)) >>> 0) / 4294967296;
}

let delayKey = "";
let delays = new Float32Array(0);

/** マスごとに、波が届く順番 (0から1) を求める */
function getDelays(
  params: SketchParameters,
  layout: CellLayout,
): Float32Array {
  const {
    arrangement,
    rowCount,
    waveTwist,
    waveRoughness,
    randomSeedValue,
  } = params;
  const key = [
    arrangement,
    rowCount,
    waveTwist,
    waveRoughness,
    randomSeedValue,
  ].join("/");
  if (key === delayKey) return delays;

  const next = new Float32Array(layout.count);
  const twist = Math.abs(waveTwist);
  for (let cell = 0; cell < layout.count; cell++) {
    const across =
      waveTwist >= 0 ? layout.across[cell] : 1 - layout.across[cell];
    // 表の位置で乱すと、6枚の三角形が同じ乱れ方になる
    const noise = hashCell(randomSeedValue, layout.tableIndex[cell]);
    next[cell] =
      (layout.depth[cell] +
        across * layout.depth[cell] * twist +
        noise * waveRoughness) /
      (1 + twist + waveRoughness);
  }
  delays = next;
  delayKey = key;
  return next;
}

/** 図形が描画範囲に収まる、マスの間隔 (px) を求める */
export function getCellSpacing(
  params: SketchParameters,
  width: number,
  height: number,
): number {
  const layout = getCellLayout(params.arrangement, params.rowCount);
  return (
    params.figureScale *
    Math.min(width / 2 / layout.extentX, height / 2 / layout.extentY)
  );
}

/** 図形全体の回転角。三角形1枚のときは回さない */
export function getFigureAngle(
  params: SketchParameters,
  timeMs: number,
): number {
  if (params.arrangement !== "crystal") return 0;
  return (
    (getStageState(params, timeMs).cycleProgress *
      params.rotationSteps *
      Math.PI) /
    3
  );
}

/** 余りからマスの大きさ (0から1) を求める */
function getResidueScale(
  params: SketchParameters,
  residue: number,
  modulus: number,
): number {
  if (residue === 0) return params.zeroCellScale;
  const ratio = modulus > 2 ? (residue - 1) / (modulus - 2) : 0;
  return params.cellScale * (1 - params.residueSizeContrast * ratio);
}

const easeInOut = (value: number) => value * value * (3 - 2 * value);

/** ある時刻のマスを順に渡す。縮みきったものは除く。余り0の半径は0もありうる */
export function forEachVisibleCell(
  params: SketchParameters,
  width: number,
  height: number,
  timeMs: number,
  visit: CellVisitor,
): void {
  const layout = getCellLayout(params.arrangement, params.rowCount);
  const cellDelays = getDelays(params, layout);
  const stage = getStageState(params, timeMs);
  const currentTable = getResidueTable(params.rowCount, stage.modulus);
  const nextTable = getResidueTable(params.rowCount, stage.nextModulus);
  const spacing = getCellSpacing(params, width, height);
  const fullRadius = spacing * CELL_CIRCUMRADIUS;
  const figureAngle = getFigureAngle(params, timeMs);
  const cos = Math.cos(figureAngle) * spacing;
  const sin = Math.sin(figureAngle) * spacing;
  const baseAngle = layout.cellAngle + figureAngle;
  const colorCount = params.residueColorHexes.length;
  const waveFront = stage.waveProgress * (1 + params.waveWidth);

  for (let cell = 0; cell < layout.count; cell++) {
    const progress = clamp(
      (waveFront - cellDelays[cell]) / params.waveWidth,
      0,
      1,
    );
    // 前半で縮んで消え、後半で次の余りになって現れる
    const isNext = progress >= 0.5;
    const modulus = isNext ? stage.nextModulus : stage.modulus;
    const residue = (isNext ? nextTable : currentTable)[
      layout.tableIndex[cell]
    ];
    const appearingRadius =
      fullRadius * easeInOut(Math.abs(progress * 2 - 1));
    if (appearingRadius < MIN_VISIBLE_RADIUS) continue;

    visit(
      width / 2 + layout.x[cell] * cos - layout.y[cell] * sin,
      height / 2 + layout.x[cell] * sin + layout.y[cell] * cos,
      appearingRadius * getResidueScale(params, residue, modulus),
      baseAngle + (progress * Math.PI) / 3,
      residue === 0 ? 0 : 1 + ((residue - 1) % colorCount),
      residue,
      appearingRadius * params.cellScale,
      layout.tableIndex[cell],
    );
  }
}
