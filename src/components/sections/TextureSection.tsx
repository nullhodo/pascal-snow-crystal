import { useAtomValue } from "jotai";
import { SparklesIcon } from "lucide-react";
import type React from "react";
import type { SketchController } from "../../hooks/useSketchController";
import { sketchParamsAtom } from "../../state/sketchStore";
import { RangeSlider } from "../ui/RangeSlider";
import { Section } from "../ui/Section";

interface Props {
  controller: SketchController;
}

/** ざらつきの有無と強さ */
export const TextureSection: React.FC<Props> = ({ controller }) => {
  const params = useAtomValue(sketchParamsAtom);
  return (
    <Section
      icon={<SparklesIcon className="w-4 h-4 text-gray-700" />}
      title="質感"
    >
      <label
        title="紙のような細かい粒を重ねる"
        className="flex items-center justify-between text-[11px] text-gray-600 font-medium cursor-pointer"
      >
        ざらつき
        <input
          type="checkbox"
          checked={params.grainEnabled}
          onChange={(event) =>
            controller.setParam("grainEnabled", event.target.checked)
          }
          className="w-4 h-4 accent-emerald-600 cursor-pointer"
        />
      </label>
      {params.grainEnabled && (
        <RangeSlider
          label="ざらつきの強さ"
          value={params.grainIntensity}
          display={params.grainIntensity.toFixed(2)}
          min={0}
          max={0.5}
          step={0.01}
          tooltip="粒の濃さ"
          onChange={(value) =>
            controller.setParam("grainIntensity", value)
          }
        />
      )}
    </Section>
  );
};
