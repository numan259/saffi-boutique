export type Unit = "cm" | "in";
// Preview values from the original demo. Shabir must confirm fields/ranges before launch.
export const measurementFields = [
  {
    key: "bust",
    label: "Bust",
    hint: "Measure around the fullest part, keeping the tape level.",
    min: 60,
    max: 180,
  },
  {
    key: "waist",
    label: "Waist",
    hint: "Measure around your natural waist, without pulling tight.",
    min: 50,
    max: 160,
  },
  {
    key: "hips",
    label: "Hips",
    hint: "Measure around the fullest part of your hips.",
    min: 70,
    max: 190,
  },
  {
    key: "shoulder",
    label: "Shoulder",
    hint: "Measure between your shoulder points across your back.",
    min: 25,
    max: 70,
  },
  {
    key: "sleeve",
    label: "Sleeve length",
    hint: "Measure from your shoulder to your preferred sleeve end.",
    min: 20,
    max: 100,
  },
  {
    key: "length",
    label: "Total length",
    hint: "Measure from the shoulder down to your preferred hem.",
    min: 70,
    max: 190,
  },
  {
    key: "height",
    label: "Height",
    hint: "Your full height, without shoes.",
    min: 120,
    max: 220,
  },
] as const;

// Body measurements in cm, based on a published Afghan Kuchi dress chart
// (seengar.com/size-chart). Hips are omitted: the skirt is full and flared.
// Length is the dress from shoulder to hem. Confirm with the maker before launch.
export const sizeChartColumns = [
  ["bust", "Bust"],
  ["waist", "Waist"],
  ["shoulder", "Shoulder"],
  ["sleeve", "Sleeve"],
  ["length", "Dress length"],
] as const;
export const sizeChart = [
  { size: "S", bust: 86, waist: 74, shoulder: 35.5, sleeve: 61, length: 107 },
  { size: "M", bust: 91, waist: 76, shoulder: 35.5, sleeve: 61, length: 112 },
  { size: "L", bust: 96.5, waist: 84, shoulder: 35.5, sleeve: 61, length: 117 },
  { size: "XL", bust: 101.5, waist: 96.5, shoulder: 38, sleeve: 61, length: 122 },
];
export const toCm = (value: number, unit: Unit) =>
  unit === "cm" ? value : value * 2.54;
export const fromCm = (value: number, unit: Unit) =>
  unit === "cm" ? value : value / 2.54;

export function convertMeasurements(
  values: Record<string, string>,
  from: Unit,
  to: Unit
) {
  if (from === to) return { ...values };
  return Object.fromEntries(
    Object.entries(values).map(([key, raw]) => {
      if (!raw.trim() || !Number.isFinite(Number(raw))) return [key, raw];
      return [
        key,
        String(Math.round(fromCm(toCm(Number(raw), from), to) * 100) / 100),
      ];
    })
  );
}
