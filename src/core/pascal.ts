/** n段目k番目のマスを、1列に並べた配列の位置に変える */
export const cellIndex = (row: number, column: number) =>
  (row * (row + 1)) / 2 + column;

const tableCache = new Map<string, Uint8Array>();
const MAX_CACHED_TABLES = 64;

/** C(n, k) を modulus で割った余りの表を、足し算だけで作る */
export function getResidueTable(
  rowCount: number,
  modulus: number,
): Uint8Array {
  const key = `${rowCount}/${modulus}`;
  const cached = tableCache.get(key);
  if (cached) return cached;

  const table = new Uint8Array(cellIndex(rowCount, 0));
  for (let row = 0; row < rowCount; row++) {
    table[cellIndex(row, 0)] = 1 % modulus;
    table[cellIndex(row, row)] = 1 % modulus;
    for (let column = 1; column < row; column++) {
      table[cellIndex(row, column)] =
        (table[cellIndex(row - 1, column - 1)] +
          table[cellIndex(row - 1, column)]) %
        modulus;
    }
  }
  if (tableCache.size >= MAX_CACHED_TABLES) tableCache.clear();
  tableCache.set(key, table);
  return table;
}

let valueTexts: string[] = [];

/** 二項係数を文字列にした表を返す。前回より段が増えたときだけ作り直す */
export function getValueTexts(rowCount: number): string[] {
  if (valueTexts.length >= cellIndex(rowCount, 0)) return valueTexts;
  const texts: string[] = [];
  let values = [1n];
  for (let row = 0; row < rowCount; row++) {
    texts.push(...values.map(String));
    const previous = values;
    values = [...previous, 1n];
    for (let column = 1; column <= row; column++) {
      values[column] = previous[column - 1] + previous[column];
    }
  }
  valueTexts = texts;
  return texts;
}
