import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import {
  FRAME_RATE,
  MAX_ENCODE_QUEUE,
  VIDEO_BITRATE,
} from "../constants/parameters";

/** 高い画質から順に試すH.264の種類 */
const CODEC_CANDIDATES = ["avc1.640034", "avc1.640033", "avc1.420033"];

/** フレーム番号から、動画内の時刻 (マイクロ秒) を求める */
const toTimestamp = (frame: number) =>
  Math.round((frame * 1_000_000) / FRAME_RATE);

/** canvasを1フレームずつ60fpsのMP4にする */
export class VideoRecorder {
  private muxer: Muxer<ArrayBufferTarget> | null = null;
  private encoder: VideoEncoder | null = null;
  private frames = 0;

  get isRecording(): boolean {
    return this.encoder !== null;
  }

  get capturedFrames(): number {
    return this.frames;
  }

  /** 符号化が追いつかず、次のフレームを待つべきか */
  get isBusy(): boolean {
    return (this.encoder?.encodeQueueSize ?? 0) > MAX_ENCODE_QUEUE;
  }

  /** H.264に合わせて偶数にした録画サイズ */
  static getSize(canvas: HTMLCanvasElement) {
    return {
      width: Math.floor(canvas.width / 2) * 2,
      height: Math.floor(canvas.height / 2) * 2,
    };
  }

  /** 録画を始める。対応していない環境では false を返す */
  async start(canvas: HTMLCanvasElement): Promise<boolean> {
    if (this.isRecording || typeof VideoEncoder === "undefined") {
      return false;
    }
    const { width, height } = VideoRecorder.getSize(canvas);
    for (const codec of CODEC_CANDIDATES) {
      const config: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate: VIDEO_BITRATE,
        framerate: FRAME_RATE,
      };
      const { supported } = await VideoEncoder.isConfigSupported(config);
      if (!supported) continue;

      const muxer = new Muxer({
        target: new ArrayBufferTarget(),
        video: { codec: "avc", width, height },
        fastStart: "in-memory",
      });
      const encoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (error) => console.error("[recorder]", error),
      });
      encoder.configure(config);
      this.muxer = muxer;
      this.encoder = encoder;
      this.frames = 0;
      console.log(`[recorder] ${width}x${height} ${codec}`);
      return true;
    }
    return false;
  }

  /** 今のcanvasを次のフレームとして加える */
  captureFrame(canvas: HTMLCanvasElement): void {
    if (this.encoder?.state !== "configured") return;
    const timestamp = toTimestamp(this.frames);
    const { width, height } = VideoRecorder.getSize(canvas);
    const frame = new VideoFrame(canvas, {
      timestamp,
      duration: toTimestamp(this.frames + 1) - timestamp,
      visibleRect: { x: 0, y: 0, width, height },
    });
    this.encoder.encode(frame, {
      keyFrame: this.frames % FRAME_RATE === 0,
    });
    frame.close();
    this.frames++;
  }

  /** 録画を終えてMP4を返す */
  async stop(): Promise<Blob | null> {
    const { encoder, muxer } = this;
    this.encoder = null;
    this.muxer = null;
    if (!encoder || !muxer || this.frames === 0) return null;
    try {
      await encoder.flush();
      encoder.close();
      muxer.finalize();
      return new Blob([muxer.target.buffer], { type: "video/mp4" });
    } catch (error) {
      console.error("[recorder] MP4を作れなかった", error);
      return null;
    }
  }
}
