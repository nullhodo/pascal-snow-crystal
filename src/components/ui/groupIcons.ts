import {
  DivideIcon,
  HexagonIcon,
  type LucideIcon,
  TriangleIcon,
  WavesIcon,
} from "lucide-react";
import type { GroupId } from "../../constants/controls";

/** パネルとランダム対象で同じ印を使う */
export const GROUP_ICONS: Record<GroupId, LucideIcon> = {
  triangle: TriangleIcon,
  modulus: DivideIcon,
  cell: HexagonIcon,
  motion: WavesIcon,
};
