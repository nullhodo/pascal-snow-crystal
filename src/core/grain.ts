import { createSeededRandom } from "../utils/random";

const TILE_SIZE = 256;
const GRAIN_SEED = 73;

let grainTile: HTMLCanvasElement | null = null;

/** 白と黒の粒を散らした、繰り返し用の画像を作る */
function getGrainTile(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const tile = document.createElement("canvas");
  tile.width = TILE_SIZE;
  tile.height = TILE_SIZE;
  const context = tile.getContext("2d");
  if (!context) return tile;
  const image = context.createImageData(TILE_SIZE, TILE_SIZE);
  const random = createSeededRandom(GRAIN_SEED);
  for (let offset = 0; offset < image.data.length; offset += 4) {
    const noise = random() + random() - 1;
    const tone = noise > 0 ? 255 : 0;
    image.data[offset] = tone;
    image.data[offset + 1] = tone;
    image.data[offset + 2] = tone;
    image.data[offset + 3] = Math.abs(noise) * 255;
  }
  context.putImageData(image, 0, 0);
  grainTile = tile;
  return tile;
}

/** 動かないざらつきを重ねる。粒の大きさは描画サイズの単位でそろう */
export function drawGrain(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number,
): void {
  const pattern = context.createPattern(getGrainTile(), "repeat");
  if (!pattern) return;
  context.save();
  context.globalAlpha = intensity;
  context.fillStyle = pattern;
  context.fillRect(0, 0, width, height);
  context.restore();
}
