import { useAtom, useAtomValue } from "jotai";
import {
  CircleIcon,
  DownloadIcon,
  FileDownIcon,
  FileUpIcon,
  ImageDownIcon,
  SplineIcon,
  SquareIcon,
} from "lucide-react";
import type React from "react";
import { useRef } from "react";
import {
  HIRES_PRESETS,
  type HiResPreset,
} from "../../constants/parameters";
import type { SketchController } from "../../hooks/useSketchController";
import {
  hiResPresetAtom,
  recordingStateAtom,
} from "../../state/sketchStore";
import { Section, buttonPrimary, buttonSecondary } from "../ui/Section";

interface Props {
  controller: SketchController;
}

/** 画像、動画、設定の保存と読み込み */
export const ExportSection: React.FC<Props> = ({ controller }) => {
  const [preset, setPreset] = useAtom(hiResPresetAtom);
  const { isRecording } = useAtomValue(recordingStateAtom);
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <Section
      icon={<DownloadIcon className="w-4 h-4 text-gray-700" />}
      title="書き出し"
    >
      <label
        title="JPGの大きさ。短いほうの辺は必ず1980px以上になる"
        className="flex items-center justify-between text-[11px] text-gray-600 font-medium"
      >
        画像のサイズ
        <select
          value={preset}
          onChange={(event) =>
            setPreset(event.target.value as HiResPreset)
          }
          className="bg-white/70 border border-gray-300/80 rounded px-1.5 py-1 text-[11px] text-gray-900 cursor-pointer"
        >
          {HIRES_PRESETS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void controller.exportImage()}
          title="今の絵を大きなJPGで保存する (P)"
          className={`${buttonPrimary} py-2`}
        >
          <ImageDownIcon className="w-4 h-4" /> JPG
        </button>
        <button
          type="button"
          onClick={controller.exportSvg}
          title="今の絵をSVGで保存する。ざらつきは含まない"
          className={`${buttonSecondary} py-2`}
        >
          <SplineIcon className="w-4 h-4" /> SVG
        </button>
        <button
          type="button"
          disabled={isRecording}
          onClick={() => void controller.startRecording()}
          title="60fpsのMP4で録画を始める (R)"
          className={`${buttonSecondary} py-2`}
        >
          <CircleIcon className="w-4 h-4 fill-red-600 text-red-600" /> 録画
        </button>
        <button
          type="button"
          disabled={!isRecording}
          onClick={() => void controller.stopRecording()}
          title="録画を止めて保存する (S)"
          className={`${buttonSecondary} py-2`}
        >
          <SquareIcon className="w-4 h-4" /> 停止
        </button>
        <button
          type="button"
          onClick={controller.exportJson}
          title="今の設定をJSONで保存する"
          className={`${buttonSecondary} py-2`}
        >
          <FileDownIcon className="w-4 h-4" /> 設定を保存
        </button>
        <button
          type="button"
          disabled={isRecording}
          onClick={() => fileInputRef.current?.click()}
          title="保存したJSONから同じ絵を再現する"
          className={`${buttonSecondary} py-2`}
        >
          <FileUpIcon className="w-4 h-4" /> 設定を読込
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        aria-label="設定ファイル"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void controller.importJson(file);
          event.target.value = "";
        }}
      />
    </Section>
  );
};
