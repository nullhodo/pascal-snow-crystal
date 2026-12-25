import { useStore } from "jotai";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  buildConfigFile,
  buildFilenameBase,
  parseConfigFile,
  resolveExportSize,
} from "../core/config";
import { CrystalSketch } from "../core/crystalSketch";
import { buildSvg } from "../core/svg";
import { getCycleDurationMs, getLoopFrameCount } from "../core/timeline";
import {
  debugFpsAtom,
  hiResPresetAtom,
  isDebugModeAtom,
  isPeriodicRandomActiveAtom,
  palettesAtom,
  randomPeriodMsAtom,
  randomTargetsAtom,
  recordingStateAtom,
  sketchParamsAtom,
  targetLoopsCountAtom,
} from "../state/sketchStore";
import type { SketchParameters } from "../types/sketch";
import { downloadBlob } from "../utils/download";
import { type ParamEditing, useParamEditing } from "./useParamEditing";
import { useToast } from "./useToast";

/** 録画の枚数表示を更新する間隔 (フレーム) */
const PROGRESS_INTERVAL = 6;
/** 周期の境目で、小数の誤差によって1フレーム遅れるのを防ぐ (ms) */
const PERIOD_EPSILON_MS = 0.001;

export interface SketchController extends Omit<ParamEditing, "commit"> {
  toggleDebug: () => void;
  togglePeriodicRandom: (isActive: boolean) => void;
  startRecording: () => Promise<void>;
  startLoopRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  exportImage: () => Promise<void>;
  exportSvg: () => void;
  exportJson: () => void;
  importJson: (file: File) => Promise<void>;
}

interface RecordingSession {
  filenameBase: string;
  width: number;
  height: number;
  startMs: number;
  params: SketchParameters;
}

/** スケッチと画面の状態をつなぎ、パネルとキーから呼ぶ操作を返す */
export function useSketchController(
  containerRef: RefObject<HTMLDivElement | null>,
): SketchController {
  const store = useStore();
  const toast = useToast();
  const { commit, ...editing } = useParamEditing();
  const sketchRef = useRef<CrystalSketch | null>(null);
  const sessionRef = useRef<RecordingSession | null>(null);
  const periodRef = useRef({ originMs: 0, index: 0 });

  const actions = useMemo(() => {
    const getParams = () => store.get(sketchParamsAtom);

    /** 絵と同じ名前のJSONを保存する */
    const saveJson = (
      filenameBase: string,
      width: number,
      height: number,
      timeMs: number,
      params = getParams(),
    ) => {
      const palettes = store.get(palettesAtom);
      const config = buildConfigFile(
        params,
        timeMs,
        (palettes[params.paletteIndex] ?? palettes[0]).title,
        width,
        height,
        store.get(randomTargetsAtom),
      );
      downloadBlob(
        new Blob([JSON.stringify(config, null, 2)], {
          type: "application/json",
        }),
        `${filenameBase}.json`,
      );
    };

    /** startMs から録画する。targetFrames があれば、その枚数で止まる */
    const record = async (
      startMs: number,
      targetFrames: number | null,
      loopCount: number,
    ) => {
      const sketch = sketchRef.current;
      if (!sketch || store.get(recordingStateAtom).isRecording) return;
      store.set(recordingStateAtom, {
        isRecording: true,
        capturedFrames: 0,
        targetFrames,
        loopCount,
      });
      const size = await sketch.startRecording(startMs);
      if (!size) {
        store.set(recordingStateAtom, (state) => ({
          ...state,
          isRecording: false,
        }));
        toast("このブラウザーでは録画できません");
        return;
      }
      // 準備を待つ間にも変わるので、録画の1枚目を描く直前にそろえる
      periodRef.current = { originMs: startMs, index: 0 };
      sessionRef.current = {
        ...size,
        filenameBase: buildFilenameBase(size.width, size.height),
        startMs,
        params: getParams(),
      };
    };

    const stopRecording = async () => {
      const sketch = sketchRef.current;
      const session = sessionRef.current;
      if (!sketch || !session) return;
      sessionRef.current = null;
      const video = await sketch.recorder.stop();
      store.set(recordingStateAtom, (state) => ({
        ...state,
        isRecording: false,
      }));
      if (!video) {
        toast("動画を保存できませんでした");
        return;
      }
      const { filenameBase, width, height, startMs, params } = session;
      downloadBlob(video, `${filenameBase}.mp4`);
      saveJson(filenameBase, width, height, startMs, params);
      toast(`保存しました: ${filenameBase}.mp4`);
    };

    return {
      toggleDebug: () => store.set(isDebugModeAtom, (isOn) => !isOn),
      togglePeriodicRandom: (isActive: boolean) => {
        periodRef.current = {
          originMs: sketchRef.current?.getTimeMs() ?? 0,
          index: 0,
        };
        store.set(isPeriodicRandomActiveAtom, isActive);
      },
      startRecording: () =>
        record(sketchRef.current?.getTimeMs() ?? 0, null, 1),
      startLoopRecording: () => {
        const loopCount = store.get(targetLoopsCountAtom);
        const loopMs = store.get(isPeriodicRandomActiveAtom)
          ? store.get(randomPeriodMsAtom)
          : getCycleDurationMs(getParams());
        return record(0, getLoopFrameCount(loopMs, loopCount), loopCount);
      },
      stopRecording,
      exportImage: async () => {
        const sketch = sketchRef.current;
        if (!sketch) return;
        const timeMs = sketch.getTimeMs();
        const view = sketch.getCanvasSize();
        const { width, height } = resolveExportSize(
          store.get(hiResPresetAtom),
          view.width,
          view.height,
        );
        const filenameBase = buildFilenameBase(width, height);
        try {
          const image = await sketch.renderJpg(width, height, timeMs);
          downloadBlob(image, `${filenameBase}.jpg`);
          saveJson(filenameBase, width, height, timeMs);
          toast(`保存しました: ${filenameBase}.jpg`);
        } catch (error) {
          console.error("[pascal-snow-crystal]", error);
          toast("画像を保存できませんでした");
        }
      },
      exportSvg: () => {
        const sketch = sketchRef.current;
        if (!sketch) return;
        const timeMs = sketch.getTimeMs();
        const { width, height } = sketch.getCanvasSize();
        const filenameBase = buildFilenameBase(width, height);
        downloadBlob(
          new Blob([buildSvg(getParams(), width, height, timeMs)], {
            type: "image/svg+xml",
          }),
          `${filenameBase}.svg`,
        );
        saveJson(filenameBase, width, height, timeMs);
        toast(`保存しました: ${filenameBase}.svg`);
      },
      exportJson: () => {
        const sketch = sketchRef.current;
        if (!sketch) return;
        const { width, height } = sketch.getCanvasSize();
        saveJson(
          buildFilenameBase(width, height),
          width,
          height,
          sketch.getTimeMs(),
        );
      },
      importJson: async (file: File) => {
        const loaded = parseConfigFile(await file.text());
        if (!loaded) {
          toast("この作品の設定ファイルではありません");
          return;
        }
        commit(loaded.parameters, true);
        sketchRef.current?.setTimeMs(loaded.timeMs);
        store.set(randomTargetsAtom, (targets) => ({
          ...targets,
          ...loaded.randomTargets,
        }));
        toast("設定を読み込みました");
      },
    };
  }, [commit, store, toast]);

  const { randomize } = editing;
  const { stopRecording } = actions;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const sketch = new CrystalSketch(container, {
      getParams: () => store.get(sketchParamsAtom),
      isDebug: () => store.get(isDebugModeAtom),
      onFps: (fps) => store.set(debugFpsAtom, fps),
      onBeforeFrame: (timeMs) => {
        if (!store.get(isPeriodicRandomActiveAtom)) return;
        const period = periodRef.current;
        const index = Math.floor(
          (timeMs - period.originMs + PERIOD_EPSILON_MS) /
            store.get(randomPeriodMsAtom),
        );
        if (index === period.index) return;
        period.index = index;
        randomize(false);
      },
      onFrameCaptured: (capturedFrames) => {
        const { targetFrames } = store.get(recordingStateAtom);
        const isFinished =
          targetFrames !== null && capturedFrames >= targetFrames;
        if (isFinished || capturedFrames % PROGRESS_INTERVAL === 0) {
          store.set(recordingStateAtom, (state) => ({
            ...state,
            capturedFrames,
          }));
        }
        if (isFinished) void stopRecording();
      },
    });
    sketchRef.current = sketch;
    return () => {
      sketch.remove();
      sketchRef.current = null;
    };
  }, [containerRef, randomize, stopRecording, store]);

  return useMemo(() => ({ ...editing, ...actions }), [actions, commit]);
}
