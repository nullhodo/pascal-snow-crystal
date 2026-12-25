import { useAtomValue } from "jotai";
import { SquareIcon } from "lucide-react";
import type React from "react";
import { FRAME_RATE } from "../constants/parameters";
import { recordingStateAtom } from "../state/sketchStore";

interface Props {
  onStopRecord: () => void;
}

/** 録画中の秒数とループの進み具合。秒数は録画した枚数から求める */
export const RecordingOverlay: React.FC<Props> = ({ onStopRecord }) => {
  const { isRecording, capturedFrames, targetFrames, loopCount } =
    useAtomValue(recordingStateAtom);
  if (!isRecording) return null;

  const progress = targetFrames ? capturedFrames / targetFrames : 0;
  const currentLoop = Math.min(
    loopCount,
    Math.floor(progress * loopCount) + 1,
  );
  return (
    <div className="fixed top-4 right-4 z-50 bg-gray-950/75 text-white rounded-md shadow-2xl backdrop-blur-xl overflow-hidden">
      <div className="flex items-center gap-3 p-2.5 pl-3.5">
        <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
        <span className="font-mono text-sm tabular-nums">
          {(capturedFrames / FRAME_RATE).toFixed(1)}秒
        </span>
        {targetFrames !== null && (
          <span className="font-mono text-xs text-gray-300">
            {currentLoop} / {loopCount}
          </span>
        )}
        <button
          type="button"
          onClick={onStopRecord}
          title="録画を止めて保存する (S)"
          aria-label="録画を止める"
          className="p-1.5 rounded-sm bg-white/15 hover:bg-white/30 cursor-pointer"
        >
          <SquareIcon className="w-3.5 h-3.5 fill-white" />
        </button>
      </div>
      {targetFrames !== null && (
        <div
          className="h-1 bg-red-600"
          style={{ width: `${progress * 100}%` }}
        />
      )}
    </div>
  );
};
