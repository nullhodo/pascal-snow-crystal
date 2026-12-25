import type {
  ChoiceParamKey,
  NumericParamKey,
  RandomTargetKey,
  RandomTargets,
  SketchParameters,
} from "../types/sketch";

interface ControlBase {
  label: string;
  tooltip: string;
  /** 初期状態でランダム対象に入れるか */
  isRandomByDefault: boolean;
  /** 今の設定で効かない項目を隠す */
  isVisible?: (params: SketchParameters) => boolean;
}

interface SliderSpec extends ControlBase {
  kind: "slider";
  key: NumericParamKey;
  min: number;
  max: number;
  step: number;
  /** ランダム実行で使う範囲 */
  randomRange: [number, number];
  format?: (value: number) => string;
}

export interface ChoiceSpec extends ControlBase {
  kind: "choice";
  key: ChoiceParamKey;
  options: { value: string; label: string }[];
}

export type ControlSpec = SliderSpec | ChoiceSpec;

export type GroupId = "triangle" | "modulus" | "cell" | "motion";

export interface ControlGroup {
  id: GroupId;
  title: string;
  controls: ControlSpec[];
}

const fixed = (digits: number) => (value: number) => value.toFixed(digits);
const hasSeveralResidues = (params: SketchParameters) =>
  params.startModulus + params.modulusCount - 1 > 2;

/** パネル、ランダム対象、ランダム実行が共有する項目の一覧 */
export const CONTROL_GROUPS: ControlGroup[] = [
  {
    id: "triangle",
    title: "三角形",
    controls: [
      {
        kind: "choice",
        key: "arrangement",
        label: "並べ方",
        tooltip: "三角形を6枚つなげて結晶にするか、1枚だけ描くか",
        options: [
          { value: "crystal", label: "結晶" },
          { value: "triangle", label: "三角形" },
        ],
        isRandomByDefault: false,
      },
      {
        kind: "slider",
        key: "rowCount",
        label: "段数",
        tooltip: "パスカルの三角形の段数。多いほど模様が細かくなる",
        min: 8,
        max: 96,
        step: 1,
        randomRange: [24, 81],
        isRandomByDefault: true,
      },
      {
        kind: "slider",
        key: "figureScale",
        label: "図形の大きさ",
        tooltip: "画面の短いほうの辺に対する大きさ",
        min: 0.4,
        max: 1,
        step: 0.01,
        randomRange: [0.8, 0.96],
        format: fixed(2),
        isRandomByDefault: false,
      },
    ],
  },
  {
    id: "modulus",
    title: "割る数",
    controls: [
      {
        kind: "slider",
        key: "startModulus",
        label: "最初の割る数",
        tooltip: "三角形の数をこの数で割り、余りで塗り分ける",
        min: 2,
        max: 12,
        step: 1,
        randomRange: [2, 9],
        isRandomByDefault: true,
      },
      {
        kind: "slider",
        key: "modulusCount",
        label: "切り替える個数",
        tooltip: "割る数を1ずつ増やして、いくつ見せたら最初に戻るか",
        min: 1,
        max: 8,
        step: 1,
        randomRange: [2, 6],
        isRandomByDefault: true,
      },
    ],
  },
  {
    id: "cell",
    title: "マス",
    controls: [
      {
        kind: "choice",
        key: "cellShape",
        label: "形",
        tooltip: "マス1つの形",
        options: [
          { value: "hexagon", label: "六角形" },
          { value: "circle", label: "円" },
        ],
        isRandomByDefault: true,
      },
      {
        kind: "choice",
        key: "numberMode",
        label: "数字",
        tooltip:
          "三角形の数か、割った余りをマスに書く。小さくて読めない数字は出ないので、段数を減らして使う",
        options: [
          { value: "none", label: "なし" },
          { value: "value", label: "元の数" },
          { value: "residue", label: "余り" },
        ],
        isRandomByDefault: false,
      },
      {
        kind: "slider",
        key: "cellScale",
        label: "大きさ",
        tooltip: "1で隣のマスとぴったり接する",
        min: 0.4,
        max: 1,
        step: 0.01,
        randomRange: [0.7, 1],
        format: fixed(2),
        isRandomByDefault: true,
      },
      {
        kind: "slider",
        key: "residueSizeContrast",
        label: "余りによる大小",
        tooltip: "余りが大きいマスほど小さくする",
        min: 0,
        max: 0.8,
        step: 0.01,
        randomRange: [0, 0.7],
        format: fixed(2),
        isRandomByDefault: true,
        isVisible: hasSeveralResidues,
      },
      {
        kind: "slider",
        key: "zeroCellScale",
        label: "割り切れたマス",
        tooltip: "余り0のマスの大きさ。0で消える",
        min: 0,
        max: 0.6,
        step: 0.01,
        randomRange: [0, 0.35],
        format: fixed(2),
        isRandomByDefault: true,
      },
    ],
  },
  {
    id: "motion",
    title: "動き",
    controls: [
      {
        kind: "slider",
        key: "stageDurationMs",
        label: "1つの割る数の長さ",
        tooltip: "次の割る数へ切り替わるまでの時間",
        min: 1000,
        max: 10000,
        step: 100,
        randomRange: [2000, 5000],
        format: (value) => `${value} ms`,
        isRandomByDefault: false,
      },
      {
        kind: "slider",
        key: "holdRatio",
        label: "止まっている割合",
        tooltip: "切り替わりが始まるまで、模様を見せる時間の割合",
        min: 0,
        max: 0.8,
        step: 0.01,
        randomRange: [0.1, 0.4],
        format: fixed(2),
        isRandomByDefault: false,
      },
      {
        kind: "slider",
        key: "waveWidth",
        label: "波の幅",
        tooltip: "小さいと細い波、大きいと全体がゆっくり変わる",
        min: 0.05,
        max: 1,
        step: 0.01,
        randomRange: [0.15, 0.8],
        format: fixed(2),
        isRandomByDefault: true,
      },
      {
        kind: "slider",
        key: "waveTwist",
        label: "波のねじれ",
        tooltip: "波を風車のように傾ける。符号で向きが変わる",
        min: -1,
        max: 1,
        step: 0.01,
        randomRange: [-1, 1],
        format: fixed(2),
        isRandomByDefault: true,
      },
      {
        kind: "slider",
        key: "waveRoughness",
        label: "波の乱れ",
        tooltip: "マスごとに切り替わる時刻をずらす",
        min: 0,
        max: 1,
        step: 0.01,
        randomRange: [0, 0.6],
        format: fixed(2),
        isRandomByDefault: true,
      },
      {
        kind: "slider",
        key: "randomSeedValue",
        label: "乱れのシード",
        tooltip: "波の乱れ方を決める番号",
        min: 0,
        max: 9999,
        step: 1,
        randomRange: [0, 9999],
        isRandomByDefault: true,
        isVisible: (params) => params.waveRoughness > 0,
      },
      {
        kind: "slider",
        key: "rotationSteps",
        label: "一巡で回る角度",
        tooltip: "60°ごとに元の形と重なるので、ループの継ぎ目が出ない",
        min: -3,
        max: 3,
        step: 1,
        randomRange: [-1, 1],
        format: (value) => `${value * 60}°`,
        isRandomByDefault: false,
        isVisible: (params) => params.arrangement === "crystal",
      },
    ],
  },
];

export const ALL_CONTROLS: ControlSpec[] = CONTROL_GROUPS.flatMap(
  (group) => group.controls,
);

export const ALL_TARGET_KEYS: RandomTargetKey[] = [
  "paletteColors",
  ...ALL_CONTROLS.map((control) => control.key),
];

export const DEFAULT_RANDOM_TARGETS: RandomTargets = {
  paletteColors: true,
  ...Object.fromEntries(
    ALL_CONTROLS.map((control) => [
      control.key,
      control.isRandomByDefault,
    ]),
  ),
};
