import { NUMBER_FONT_FAMILY } from "../constants/parameters";
import type { SketchParameters } from "../types/sketch";
import {
  CIRCLE_RATIO,
  MIN_VISIBLE_RADIUS,
  forEachVisibleCell,
} from "./cells";
import { forEachNumber } from "./numbers";

const round = (value: number) => value.toFixed(2);

/** 今の絵をSVGにする。色ごとに1つのグループにまとめる */
export function buildSvg(
  params: SketchParameters,
  width: number,
  height: number,
  timeMs: number,
): string {
  const colors = [params.zeroColorHex, ...params.residueColorHexes];
  const groups: string[][] = colors.map(() => []);
  forEachVisibleCell(
    params,
    width,
    height,
    timeMs,
    (x, y, radius, angle, colorIndex) => {
      if (radius < MIN_VISIBLE_RADIUS) return;
      if (params.cellShape === "circle") {
        groups[colorIndex].push(
          `<circle cx="${round(x)}" cy="${round(y)}" r="${round(radius * CIRCLE_RATIO)}"/>`,
        );
        return;
      }
      const points: string[] = [];
      for (let corner = 0; corner < 6; corner++) {
        const cornerAngle = angle + (corner * Math.PI) / 3;
        points.push(
          `${round(x + radius * Math.cos(cornerAngle))},${round(y + radius * Math.sin(cornerAngle))}`,
        );
      }
      groups[colorIndex].push(`<polygon points="${points.join(" ")}"/>`);
    },
  );
  const body = groups
    .map((shapes, index) => ({ shapes, color: colors[index] }))
    .filter(({ shapes }) => shapes.length > 0)
    .map(
      ({ shapes, color }) => `<g fill="${color}">${shapes.join("")}</g>`,
    )
    .join("\n");
  const numbers: string[] = [];
  forEachNumber(
    params,
    width,
    height,
    timeMs,
    (x, y, text, fontSize, color) =>
      numbers.push(
        `<text x="${round(x)}" y="${round(y)}" font-size="${round(fontSize)}" fill="${color}">${text}</text>`,
      ),
  );
  const numberGroup =
    numbers.length > 0
      ? `<g font-family='${NUMBER_FONT_FAMILY}' font-weight="700" text-anchor="middle">${numbers.join("")}</g>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" fill="${params.backgroundColorHex}"/>
${body}
${numberGroup}
</svg>
`;
}
