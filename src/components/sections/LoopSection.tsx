import { useAtom, useAtomValue } from "jotai";
import { RepeatIcon, VideoIcon } from "lucide-react";
import type React from "react";
import { FRAME_RATE } from "../../constants/parameters";
import {
  getCycleDurationMs,
  getLoopFrameCount,
} from "../../core/timeline";
import type { SketchController } from "../../hooks/useSketchController";
import {
  isPeriodicRandomActiveAtom,
  randomPeriodMsAtom,
  recordingStateAtom,
  sketchParamsAtom,
  targetLoopsCountAtom,
} from "../../state/sketchStore";
import { RangeSlider } from "../ui/RangeSlider";
import { Section, buttonSecondary } from "../ui/Section";

interface Props {
  controller: SketchController;
}

/** 自動ランダムと、ループの回数を決めた録画 */
export const LoopSection: React.FC<Props> = ({ controller }) => {
  const params = useAtomValue(sketchParamsAtom);
  const isPeriodic = useAtomValue(isPeriodicRandomActiveAtom);
  const [periodMs, setPeriodMs] = useAtom(randomPeriodMsAtom);
  const [loopCount, setLoopCount] = useAtom(targetLoopsCountAtom);
  const { isRecording } = useAtomValue(recordingStateAtom);
  const loopMs = isPeriodic ? periodMs : getCycleDurationMs(params);
  const seconds = getLoopFrameCount(loopMs, loopCount) / FRAME_RATE;

  return (
    <Section
      icon={<RepeatIcon className="w-4 h-4 text-gray-700" />}
      title="ループ"
    >
      <label
        title="一定の周期で、選んだ対象をランダムに変える"
        className="flex items-center justify-between text-[11px] text-gray-600 font-medium cursor-pointer"
      >
        自動ランダム
        <input
          type="checkbox"
          checked={isPeriodic}
          disabled={isRecording}
          onChange={(event) =>
            controller.togglePeriodicRandom(event.target.checked)
          }
          className="w-4 h-4 accent-emerald-600 cursor-pointer"
        />
      </label>
      {isPeriodic && (
        <RangeSlider
          label="変わる周期"
          value={periodMs}
          display={`${periodMs} ms`}
          min={500}
          max={10000}
          step={100}
          disabled={isRecording}
          tooltip="ランダムに変わるまでの時間"
          onChange={setPeriodMs}
        />
      )}
      <RangeSlider
        label="録画するループ数"
        value={loopCount}
        display={`${loopCount}回 / ${seconds.toFixed(1)}秒`}
        min={1}
        max={20}
        step={1}
        disabled={isRecording}
        tooltip="自動ランダム中はその1周期、それ以外は割る数の一巡を1ループと数える"
        onChange={setLoopCount}
      />
      <button
        type="button"
        disabled={isRecording}
        onClick={() => void controller.startLoopRecording()}
        title="最初から録画し、指定した回数ちょうどで止めて保存する"
        className={`${buttonSecondary} w-full py-2`}
      >
        <VideoIcon className="w-4 h-4" /> ループを録画
      </button>
    </Section>
  );
};
