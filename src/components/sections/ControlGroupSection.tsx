import { useAtomValue } from "jotai";
import type React from "react";
import type { ChoiceSpec, ControlGroup } from "../../constants/controls";
import type { SketchController } from "../../hooks/useSketchController";
import { sketchParamsAtom } from "../../state/sketchStore";
import { RangeSlider } from "../ui/RangeSlider";
import { Section } from "../ui/Section";
import { GROUP_ICONS } from "../ui/groupIcons";

interface Props {
  group: ControlGroup;
  controller: SketchController;
}

interface ChoiceProps {
  spec: ChoiceSpec;
  value: string;
  onChange: (value: string) => void;
}

/** 2つほどの選択肢を横に並べて切り替える */
const ChoiceControl: React.FC<ChoiceProps> = ({
  spec,
  value,
  onChange,
}) => (
  <div
    title={spec.tooltip}
    className="flex items-center justify-between gap-3"
  >
    <span className="text-[11px] text-gray-600 font-medium">
      {spec.label}
    </span>
    <div className="flex border border-gray-300/80 rounded overflow-hidden">
      {spec.options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`px-3 py-1 text-[11px] font-medium cursor-pointer transition ${
            option.value === value
              ? "bg-gray-900/90 text-white"
              : "bg-white/70 hover:bg-white/95 text-gray-700"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

/** 項目の一覧から、1分類ぶんのスライダーと切り替えを作る */
export const ControlGroupSection: React.FC<Props> = ({
  group,
  controller,
}) => {
  const params = useAtomValue(sketchParamsAtom);
  const Icon = GROUP_ICONS[group.id];

  return (
    <Section
      icon={<Icon className="w-4 h-4 text-gray-700" />}
      title={group.title}
    >
      {group.controls
        .filter((spec) => spec.isVisible?.(params) ?? true)
        .map((spec) =>
          spec.kind === "choice" ? (
            <ChoiceControl
              key={spec.key}
              spec={spec}
              value={params[spec.key]}
              onChange={(value) =>
                controller.setParam(spec.key, value as never)
              }
            />
          ) : (
            <RangeSlider
              key={spec.key}
              label={spec.label}
              value={params[spec.key]}
              display={spec.format?.(params[spec.key])}
              min={spec.min}
              max={spec.max}
              step={spec.step}
              tooltip={spec.tooltip}
              onChange={(value) => controller.setParam(spec.key, value)}
            />
          ),
        )}
    </Section>
  );
};
