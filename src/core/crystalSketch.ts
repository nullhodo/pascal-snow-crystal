import p5 from "p5";
import {
  FRAME_RATE,
  JPEG_QUALITY,
  NUMBER_FONT_FAMILY,
} from "../constants/parameters";
import type { SketchParameters } from "../types/sketch";
import { CellPainter } from "./cellPainter";
import { VideoRecorder } from "./recorder";
import { renderArtwork, renderDebug } from "./renderer";
import { getRecordingTimeMs } from "./timeline";

interface SketchCallbacks {
  getParams: () => SketchParameters;
  isDebug: () => boolean;
  /** 描く直前に呼ぶ。周期ごとの処理はここで行う */
  onBeforeFrame: (timeMs: number) => void;
  onFps: (fps: number) => void;
  /** 1フレーム録画するごとに呼ぶ */
  onFrameCaptured: (capturedFrames: number) => void;
}

/** 止まっていたあとに時刻が飛ばないよう、1フレームで進める上限 (ms) */
const MAX_FRAME_DELTA_MS = 100;
const FPS_REPORT_INTERVAL = 20;

/** p5のcanvasと作品の時刻を持ち、描画・録画・画像の書き出しを行う */
export class CrystalSketch {
  readonly recorder = new VideoRecorder();
  private readonly painter = new CellPainter();
  private readonly instance: p5;
  private canvas: HTMLCanvasElement | null = null;
  private timeMs = 0;
  private recordingStartMs = 0;

  constructor(
    container: HTMLElement,
    private readonly callbacks: SketchCallbacks,
  ) {
    // canvasは書体の読み込みを待たないので、先に頼んでおく
    void document.fonts.load(
      `700 16px ${NUMBER_FONT_FAMILY}`,
      "0123456789",
    );
    this.instance = new p5(this.defineSketch, container);
  }

  private defineSketch = (p: p5) => {
    p.setup = () => {
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      const renderer = p.createCanvas(p.windowWidth, p.windowHeight);
      this.canvas = renderer.elt as HTMLCanvasElement;
      p.frameRate(FRAME_RATE);
    };
    p.draw = () => this.drawFrame(p);
    p.windowResized = () => {
      // 録画中はサイズを変えられない
      if (!this.recorder.isRecording) {
        p.resizeCanvas(p.windowWidth, p.windowHeight);
      }
    };
  };

  /** 時刻を進めて1枚描き、録画中ならそのまま動画に加える */
  private drawFrame(p: p5): void {
    const { recorder, callbacks } = this;
    const isRecording = recorder.isRecording;
    if (isRecording) {
      if (recorder.isBusy) return;
      this.timeMs = getRecordingTimeMs(
        this.recordingStartMs,
        recorder.capturedFrames,
      );
    } else {
      this.timeMs += Math.min(MAX_FRAME_DELTA_MS, p.deltaTime);
    }
    callbacks.onBeforeFrame(this.timeMs);

    const params = callbacks.getParams();
    const context = p.drawingContext as CanvasRenderingContext2D;
    renderArtwork(
      context,
      this.painter,
      params,
      p.width,
      p.height,
      p.pixelDensity(),
      this.timeMs,
    );

    if (isRecording && this.canvas) {
      recorder.captureFrame(this.canvas);
      callbacks.onFrameCaptured(recorder.capturedFrames);
    }
    if (callbacks.isDebug()) {
      // 録画に加えたあとで重ね、動画には写さない
      renderDebug(context, params, p.width, p.height, this.timeMs);
      if (p.frameCount % FPS_REPORT_INTERVAL === 0) {
        callbacks.onFps(Math.round(p.frameRate()));
      }
    }
  }

  getTimeMs(): number {
    return this.timeMs;
  }

  setTimeMs(timeMs: number): void {
    this.timeMs = timeMs;
  }

  getCanvasSize(): { width: number; height: number } {
    return { width: this.instance.width, height: this.instance.height };
  }

  /** 録画を始め、動画のサイズを返す。始められなければ null */
  async startRecording(
    startMs: number,
  ): Promise<{ width: number; height: number } | null> {
    if (!this.canvas) return null;
    this.recordingStartMs = startMs;
    const isStarted = await this.recorder.start(this.canvas);
    return isStarted ? VideoRecorder.getSize(this.canvas) : null;
  }

  /** 画面とは別のcanvasに、画面と同じ構図で大きく描いてJPGにする */
  async renderJpg(
    width: number,
    height: number,
    timeMs: number,
  ): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvasを用意できない");
    const { width: viewWidth, height: viewHeight } = this.getCanvasSize();
    const scale =
      Math.min(width, height) / Math.min(viewWidth, viewHeight);
    context.scale(scale, scale);
    renderArtwork(
      context,
      this.painter,
      this.callbacks.getParams(),
      width / scale,
      height / scale,
      scale,
      timeMs,
    );
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(new Error("JPGにできない")),
        "image/jpeg",
        JPEG_QUALITY,
      );
    });
  }

  remove(): void {
    this.instance.remove();
    this.painter.dispose();
  }
}
