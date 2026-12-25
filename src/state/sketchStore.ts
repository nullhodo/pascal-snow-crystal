import { atom } from "jotai";
import { DEFAULT_RANDOM_TARGETS } from "../constants/controls";
import { PALETTES } from "../constants/palettes";
import {
  DEFAULT_PARAMETERS,
  type HiResPreset,
} from "../constants/parameters";
import { type HistoryState, createHistory } from "../core/history";
import type {
  Palette,
  RandomTargets,
  SketchParameters,
} from "../types/sketch";

export const sketchParamsAtom = atom<SketchParameters>(DEFAULT_PARAMETERS);
export const palettesAtom = atom<Palette[]>(PALETTES);
export const historyAtom = atom<HistoryState<SketchParameters>>(
  createHistory<SketchParameters>(),
);
export const randomTargetsAtom = atom<RandomTargets>(
  DEFAULT_RANDOM_TARGETS,
);

export const isPanelOpenAtom = atom<boolean>(true);
/** 操作がなくて自動で閉じたとき true */
export const isIdleCollapsedAtom = atom<boolean>(false);
export const isRandomTargetsDrawerOpenAtom = atom<boolean>(false);

export const isDebugModeAtom = atom<boolean>(false);
export const debugFpsAtom = atom<number>(0);

interface RecordingState {
  isRecording: boolean;
  capturedFrames: number;
  /** 自動で止まる枚数。手動で止める録画では null */
  targetFrames: number | null;
  loopCount: number;
}

export const recordingStateAtom = atom<RecordingState>({
  isRecording: false,
  capturedFrames: 0,
  targetFrames: null,
  loopCount: 1,
});

export const isPeriodicRandomActiveAtom = atom<boolean>(false);
export const randomPeriodMsAtom = atom<number>(4000);
export const targetLoopsCountAtom = atom<number>(1);
export const hiResPresetAtom = atom<HiResPreset>("auto");

interface ToastMessage {
  id: number;
  message: string;
}
export const toastAtom = atom<ToastMessage | null>(null);
