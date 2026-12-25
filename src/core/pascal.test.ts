import { describe, expect, it } from "vitest";
import { cellIndex, getResidueTable, getValueTexts } from "./pascal";

describe("余りの表", () => {
  it("二項係数を割った余りと一致する", () => {
    let row = [1n];
    for (let n = 0; n < 60; n++) {
      for (const modulus of [2, 6, 9, 19]) {
        const table = getResidueTable(60, modulus);
        row.forEach((value, k) => {
          expect(table[cellIndex(n, k)]).toBe(
            Number(value % BigInt(modulus)),
          );
        });
      }
      row = [1n, ...row.slice(1).map((v, k) => v + row[k]), 1n];
    }
  });
});

describe("元の数の表", () => {
  it("桁の大きい数も正確に書く", () => {
    const texts = getValueTexts(96);
    expect(texts.slice(cellIndex(4, 0), cellIndex(5, 0))).toEqual([
      "1",
      "4",
      "6",
      "4",
      "1",
    ]);
    expect(texts[cellIndex(60, 30)]).toBe("118264581564861424");
    expect(texts).toHaveLength(cellIndex(96, 0));
  });
});
