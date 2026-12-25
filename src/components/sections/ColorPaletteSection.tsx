import { useAtomValue } from "jotai";
import {
  CheckIcon,
  ChevronDownIcon,
  DicesIcon,
  PaletteIcon,
  ShuffleIcon,
  WandSparklesIcon,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { getPaletteBands } from "../../core/palette";
import type { SketchController } from "../../hooks/useSketchController";
import { palettesAtom, sketchParamsAtom } from "../../state/sketchStore";
import type { Palette } from "../../types/sketch";
import { RangeSlider } from "../ui/RangeSlider";
import { Section, buttonSecondary } from "../ui/Section";

interface Props {
  controller: SketchController;
}

/** パレットの色を並べた帯 */
const PaletteBand: React.FC<{ palette: Palette }> = ({ palette }) => (
  <span
    className="block h-3 w-full rounded-sm border border-black/10"
    style={{ background: getPaletteBands(palette) }}
  />
);

/** 色の見本と名前がついた色選択 */
const ColorPicker: React.FC<{
  label: string;
  tooltip: string;
  value: string;
  onChange: (hex: string) => void;
}> = ({ label, tooltip, value, onChange }) => (
  <label
    title={tooltip}
    className="flex items-center gap-1.5 text-[11px] text-gray-700 cursor-pointer"
  >
    <input
      type="color"
      value={value}
      onChange={(event) => onChange(event.target.value.toUpperCase())}
      className="w-6 h-6 flex-shrink-0 cursor-pointer bg-transparent"
    />
    {label}
  </label>
);

export const ColorPaletteSection: React.FC<Props> = ({ controller }) => {
  const params = useAtomValue(sketchParamsAtom);
  const palettes = useAtomValue(palettesAtom);
  const [isOpen, setIsOpen] = useState(false);
  const [seedColor, setSeedColor] = useState("#F2545B");
  const [hueSpread, setHueSpread] = useState(30);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const current = palettes[params.paletteIndex] ?? palettes[0];
  const colorCount = params.residueColorHexes.length;

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: PointerEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () =>
      document.removeEventListener("pointerdown", handleOutside);
  }, [isOpen]);

  return (
    <Section
      icon={<PaletteIcon className="w-4 h-4 text-gray-700" />}
      title="配色"
      action={
        <div className="flex gap-1">
          <button
            type="button"
            onClick={controller.shuffleColors}
            title="背景はそのままで、色の割り当てを混ぜる"
            aria-label="色の割り当てを混ぜる"
            className={`${buttonSecondary} p-1.5`}
          >
            <ShuffleIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={controller.pickRandomPalette}
            title="パレットをランダムに選ぶ"
            aria-label="パレットをランダムに選ぶ"
            className={`${buttonSecondary} p-1.5`}
          >
            <DicesIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      }
    >
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          title="パレットを選ぶ"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((isShown) => !isShown)}
          className={`${buttonSecondary} w-full flex-col !items-stretch p-2`}
        >
          <span className="flex items-center justify-between text-[11px]">
            {current.title}
            <ChevronDownIcon
              className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
            />
          </span>
          <PaletteBand palette={current} />
        </button>
        {isOpen && (
          <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white/95 backdrop-blur-xl border border-gray-200 rounded shadow-2xl max-h-72 overflow-y-auto custom-scrollbar">
            {palettes.map((palette, index) => (
              <button
                type="button"
                key={palette.title}
                title={palette.comment}
                onClick={() => {
                  controller.applyPalette(index);
                  setIsOpen(false);
                }}
                className="w-full text-left px-2.5 py-2 space-y-1 cursor-pointer hover:bg-gray-200/60"
              >
                <span className="flex items-center justify-between text-[11px] text-gray-900">
                  {palette.title}
                  {index === params.paletteIndex && (
                    <CheckIcon className="w-3.5 h-3.5" />
                  )}
                </span>
                <PaletteBand palette={palette} />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] text-gray-600 font-medium">
          背景にする色
        </span>
        <div className="flex flex-wrap gap-1.5">
          {current.colors.map(({ hex, name }) => {
            const isBackground =
              hex.toUpperCase() ===
              params.backgroundColorHex.toUpperCase();
            return (
              <button
                type="button"
                key={hex + name}
                title={`${name} ${hex}`}
                aria-label={`${name}を背景にする`}
                aria-pressed={isBackground}
                onClick={() =>
                  controller.applyPalette(params.paletteIndex, hex)
                }
                style={{ backgroundColor: hex }}
                className="w-6 h-6 rounded-sm border border-black/15 cursor-pointer flex items-center justify-center"
              >
                {isBackground && (
                  <CheckIcon className="w-4 h-4 p-0.5 rounded-full bg-white text-gray-900" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 pt-3 border-t border-gray-200/60">
        <ColorPicker
          label="背景"
          tooltip="背景の色"
          value={params.backgroundColorHex}
          onChange={(hex) =>
            controller.setParam("backgroundColorHex", hex)
          }
        />
        <ColorPicker
          label="余り0"
          tooltip="割り切れたマスの色"
          value={params.zeroColorHex}
          onChange={(hex) => controller.setParam("zeroColorHex", hex)}
        />
        {params.residueColorHexes.map((hex, index) => (
          <ColorPicker
            // biome-ignore lint/suspicious/noArrayIndexKey: 余りの番号が色の並び順と一致する
            key={index}
            label={`余り${index + 1}`}
            tooltip={`余り${index + 1}の色。余り${index + 1 + colorCount}以降にも繰り返し使う`}
            value={hex}
            onChange={(nextHex) =>
              controller.setParam(
                "residueColorHexes",
                params.residueColorHexes.map((color, position) =>
                  position === index ? nextHex : color,
                ),
              )
            }
          />
        ))}
      </div>

      <div className="space-y-2 pt-3 border-t border-gray-200/60">
        <div className="flex items-center justify-between">
          <ColorPicker
            label="1色から作る"
            tooltip="もとにする色"
            value={seedColor}
            onChange={setSeedColor}
          />
          <button
            type="button"
            onClick={() =>
              controller.generateGradientTheme(seedColor, hueSpread)
            }
            title="もとの色の色相・彩度・明度をずらして、パレットを作る"
            className={`${buttonSecondary} px-2.5 py-1`}
          >
            <WandSparklesIcon className="w-3.5 h-3.5" /> 生成
          </button>
        </div>
        <RangeSlider
          label="色相の広がり"
          value={hueSpread}
          display={`${hueSpread}°`}
          min={0}
          max={120}
          step={1}
          tooltip="大きいほど、違う色味が混ざる"
          onChange={setHueSpread}
        />
      </div>
    </Section>
  );
};
