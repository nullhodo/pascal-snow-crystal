import { FRAME_RATE } from "../constants/parameters";
import type { SketchParameters } from "../types/sketch";
import { clamp } from "../utils/math";

interface StageState {
  modulus: number;
  nextModulus: number;
  /** 0で切り替わる前、1で切り替わりが終わる */
  waveProgress: number;
  /** 一巡のうち、どこまで進んだか */
  cycleProgress: number;
}

/** 割る数が最初に戻るまでの長さ */
export const getCycleDurationMs = (params: SketchParameters) =>
  params.stageDurationMs * params.modulusCount;

/** 時刻から、今の割る数と切り替わりの進み具合を求める */
export function getStageState(
  params: SketchParameters,
  timeMs: number,
): StageState {
  const { startModulus, modulusCount, stageDurationMs, holdRatio } =
    params;
  const cycleMs = getCycleDurationMs(params);
  const cycleTime = ((timeMs % cycleMs) + cycleMs) % cycleMs;
  const stage = Math.min(
    modulusCount - 1,
    Math.floor(cycleTime / stageDurationMs),
  );
  const stageProgress = cycleTime / stageDurationMs - stage;
  return {
    modulus: startModulus + stage,
    nextModulus: startModulus + ((stage + 1) % modulusCount),
    waveProgress: clamp(
      (stageProgress - holdRatio) / (1 - holdRatio),
      0,
      1,
    ),
    cycleProgress: cycleTime / cycleMs,
  };
}

/** 録画の長さをフレーム数に直す */
export const getLoopFrameCount = (loopMs: number, loopCount: number) =>
  Math.round((loopMs * loopCount * FRAME_RATE) / 1000);

/** 録画したフレーム数から、作品の時刻を求める */
export const getRecordingTimeMs = (startMs: number, frameIndex: number) =>
  startMs + (frameIndex * 1000) / FRAME_RATE;
