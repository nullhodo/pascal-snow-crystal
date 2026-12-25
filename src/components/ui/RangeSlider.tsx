import type React from "react";

interface Props {
  label: string;
  value: number;
  /** Text shown next to the label (defaults to the raw value). */
  display?: string;
  min: number;
  max: number;
  step: number;
  tooltip?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** Labelled range input with the current value, used across the panel. */
export const RangeSlider: React.FC<Props> = ({
  label,
  value,
  display,
  min,
  max,
  step,
  tooltip,
  disabled,
  onChange,
}) => (
  <div className="space-y-1" title={tooltip}>
    <div className="flex justify-between text-[11px] text-gray-600 font-medium">
      <span>{label}</span>
      <span className="text-gray-900 font-mono">{display ?? value}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number.parseFloat(e.target.value))}
      className="w-full accent-emerald-600 bg-gray-200 rounded h-1.5 cursor-pointer"
    />
  </div>
);
