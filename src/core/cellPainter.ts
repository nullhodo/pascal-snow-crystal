import type { SketchParameters } from "../types/sketch";
import { hexToRgb } from "../utils/color";
import { MIN_VISIBLE_RADIUS, forEachVisibleCell } from "./cells";
import { getCellLayout } from "./layout";

/** 1マスあたりの値: x, y, 半径, 角度, 赤, 緑, 青 */
const VALUES_PER_CELL = 7;
const BYTES_PER_CELL = VALUES_PER_CELL * Float32Array.BYTES_PER_ELEMENT;

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec4 aCell;
layout(location = 1) in vec3 aColor;
uniform vec2 uSize;
uniform float uPixelScale;
out vec2 vLocal;
flat out float vRadius;
flat out vec3 vColor;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vRadius = aCell.z * uPixelScale;
  vec2 offset = corner * (vRadius + 1.0);
  float c = cos(aCell.w);
  float s = sin(aCell.w);
  vLocal = vec2(c * offset.x + s * offset.y, c * offset.y - s * offset.x);
  vColor = aColor;
  vec2 position = (aCell.xy * uPixelScale + offset) / (uSize * uPixelScale);
  gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vLocal;
flat in float vRadius;
flat in vec3 vColor;
uniform bool uIsCircle;
out vec4 outColor;
const float INNER_RATIO = 0.8660254;

void main() {
  vec2 p = abs(vLocal);
  float reach = uIsCircle ? length(p) : max(p.y, p.x * INNER_RATIO + p.y * 0.5);
  float alpha = clamp(vRadius * INNER_RATIO - reach + 0.5, 0.0, 1.0);
  outColor = vec4(vColor * alpha, alpha);
}`;

/** シェーダーを1つコンパイルする */
function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("シェーダーを用意できない");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "シェーダーのエラー");
  }
  return shader;
}

/** 全部のマスを、WebGLの1回の命令でまとめて描く */
export class CellPainter {
  private readonly canvas = document.createElement("canvas");
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private values = new Float32Array(0);

  constructor() {
    const gl = this.canvas.getContext("webgl2", { antialias: false });
    if (!gl) throw new Error("WebGL2を使えない");
    const program = gl.createProgram();
    if (!program) throw new Error("シェーダーを用意できない");
    gl.attachShader(
      program,
      compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER),
    );
    gl.attachShader(
      program,
      compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER),
    );
    gl.linkProgram(program);
    gl.useProgram(program);
    this.gl = gl;
    this.program = program;

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, BYTES_PER_CELL, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, BYTES_PER_CELL, 16);
    gl.vertexAttribDivisor(1, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** 背景が透明な絵を作り、そのcanvasを返す */
  paint(
    params: SketchParameters,
    width: number,
    height: number,
    pixelScale: number,
    timeMs: number,
  ): HTMLCanvasElement {
    const { gl, canvas, program } = this;
    const pixelWidth = Math.round(width * pixelScale);
    const pixelHeight = Math.round(height * pixelScale);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      gl.viewport(0, 0, pixelWidth, pixelHeight);
    }

    const { count } = getCellLayout(params.arrangement, params.rowCount);
    if (this.values.length < count * VALUES_PER_CELL) {
      this.values = new Float32Array(count * VALUES_PER_CELL);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        this.values.byteLength,
        gl.DYNAMIC_DRAW,
      );
    }
    const { values } = this;
    const colors = [params.zeroColorHex, ...params.residueColorHexes].map(
      hexToRgb,
    );
    let offset = 0;
    forEachVisibleCell(
      params,
      width,
      height,
      timeMs,
      (x, y, radius, angle, colorIndex) => {
        if (radius < MIN_VISIBLE_RADIUS) return;
        const color = colors[colorIndex];
        values[offset] = x;
        values[offset + 1] = y;
        values[offset + 2] = radius;
        values[offset + 3] = angle;
        values[offset + 4] = color[0] / 255;
        values[offset + 5] = color[1] / 255;
        values[offset + 6] = color[2] / 255;
        offset += VALUES_PER_CELL;
      },
    );

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, values, 0, offset);
    gl.uniform2f(gl.getUniformLocation(program, "uSize"), width, height);
    gl.uniform1f(
      gl.getUniformLocation(program, "uPixelScale"),
      pixelScale,
    );
    gl.uniform1i(
      gl.getUniformLocation(program, "uIsCircle"),
      params.cellShape === "circle" ? 1 : 0,
    );
    gl.drawArraysInstanced(
      gl.TRIANGLE_STRIP,
      0,
      4,
      offset / VALUES_PER_CELL,
    );
    return canvas;
  }

  /** GPUの資源を手放す */
  dispose(): void {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
