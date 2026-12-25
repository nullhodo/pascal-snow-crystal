import type { Arrangement } from "../types/sketch";
import { cellIndex } from "./pascal";

/** マスの間隔を1としたときの、六角形の中心から頂点まで */
export const CELL_CIRCUMRADIUS = 1 / Math.sqrt(3);
const ROW_HEIGHT = Math.sqrt(3) / 2;

export interface CellLayout {
  count: number;
  /** マスの間隔を1とした座標。原点は図形の中心 */
  x: Float32Array;
  y: Float32Array;
  /** 余りの表での位置 */
  tableIndex: Uint16Array;
  /** 頂点からの距離 (0から1) */
  depth: Float32Array;
  /** 段の中での左右の位置 (0から1) */
  across: Float32Array;
  /** 六角形の頂点の向き */
  cellAngle: number;
  extentX: number;
  extentY: number;
}

/** マスを count 個ぶん入れられる、空の配置を作る */
function createEmptyLayout(count: number): CellLayout {
  return {
    count,
    x: new Float32Array(count),
    y: new Float32Array(count),
    tableIndex: new Uint16Array(count),
    depth: new Float32Array(count),
    across: new Float32Array(count),
    cellAngle: 0,
    extentX: 0,
    extentY: 0,
  };
}

/** 頂点を中心に集め、隣の三角形と辺を共有させて六角形にする */
function buildCrystalLayout(rowCount: number): CellLayout {
  const layout = createEmptyLayout(1 + 3 * rowCount * (rowCount - 1));
  let cell = 1;
  for (let row = 1; row < rowCount; row++) {
    for (let sector = 0; sector < 6; sector++) {
      const startAngle = (sector * Math.PI) / 3 - Math.PI / 2;
      const endAngle = startAngle + Math.PI / 3;
      // 右端のマスは、次の三角形の左端と同じなので置かない
      for (let column = 0; column < row; column++) {
        layout.x[cell] =
          (row - column) * Math.cos(startAngle) +
          column * Math.cos(endAngle);
        layout.y[cell] =
          (row - column) * Math.sin(startAngle) +
          column * Math.sin(endAngle);
        layout.tableIndex[cell] = cellIndex(row, column);
        layout.depth[cell] = row / Math.max(1, rowCount - 1);
        layout.across[cell] = column / row;
        cell++;
      }
    }
  }
  // どの角度に回しても収まるよう、外接円の半径を使う
  layout.extentX = rowCount - 1 + CELL_CIRCUMRADIUS;
  layout.extentY = layout.extentX;
  return layout;
}

/** 頂点を上にして、三角形を1枚置く */
function buildTriangleLayout(rowCount: number): CellLayout {
  const layout = createEmptyLayout((rowCount * (rowCount + 1)) / 2);
  const middleY = ((rowCount - 1) * ROW_HEIGHT) / 2;
  let cell = 0;
  for (let row = 0; row < rowCount; row++) {
    for (let column = 0; column <= row; column++) {
      layout.x[cell] = column - row / 2;
      layout.y[cell] = row * ROW_HEIGHT - middleY;
      layout.tableIndex[cell] = cellIndex(row, column);
      layout.depth[cell] = row / Math.max(1, rowCount - 1);
      layout.across[cell] = row === 0 ? 0.5 : column / row;
      cell++;
    }
  }
  layout.cellAngle = Math.PI / 6;
  // 切り替わる途中でマスが回っても収まるよう、頂点までの長さを足す
  layout.extentX = (rowCount - 1) / 2 + CELL_CIRCUMRADIUS;
  layout.extentY = middleY + CELL_CIRCUMRADIUS;
  return layout;
}

let cachedKey = "";
let cachedLayout: CellLayout | null = null;

/** 並べ方と段数から配置を求める。同じ条件なら前回の結果を返す */
export function getCellLayout(
  arrangement: Arrangement,
  rowCount: number,
): CellLayout {
  const key = `${arrangement}/${rowCount}`;
  if (cachedLayout && cachedKey === key) return cachedLayout;
  cachedLayout =
    arrangement === "crystal"
      ? buildCrystalLayout(rowCount)
      : buildTriangleLayout(rowCount);
  cachedKey = key;
  console.log(`[pascal-snow-crystal] ${key}段: ${cachedLayout.count}マス`);
  return cachedLayout;
}
