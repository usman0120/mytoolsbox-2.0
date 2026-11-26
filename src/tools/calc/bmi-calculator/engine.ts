import { num, type CalcDef } from "@/lib/calc/types";

export interface DetailedBMI {
  bmi: number;
  category: string;
  categoryColor: string;
  prime: number;
  ponderalIndex: number;
  healthyWeightRange: {
    minKg: number;
    maxKg: number;
    minLbs: number;
    maxLbs: number;
  };
  weightDeltaToNormal: number; // kg to gain (+) or lose (-) to reach normal boundary
}

export function calculateBMI(
  weightKg: number,
  heightCm: number
): { bmi: number; category: string } {
  if (heightCm <= 0 || weightKg <= 0) return { bmi: 0, category: "Invalid" };
  const heightM = heightCm / 100;
  const rawBmi = weightKg / (heightM * heightM);
  const bmi = Math.round(rawBmi * 10) / 10;

  let category = "Normal weight";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi < 25) category = "Normal weight";
  else if (bmi < 30) category = "Overweight";
  else category = "Obese";

  return { bmi, category };
}

export function calculateDetailedBMI(
  weightKg: number,
  heightCm: number
): DetailedBMI {
  if (heightCm <= 0 || weightKg <= 0) {
    return {
      bmi: 0,
      category: "Invalid",
      categoryColor: "#94a3b8",
      prime: 0,
      ponderalIndex: 0,
      healthyWeightRange: { minKg: 0, maxKg: 0, minLbs: 0, maxLbs: 0 },
      weightDeltaToNormal: 0,
    };
  }

  const heightM = heightCm / 100;
  const rawBmi = weightKg / (heightM * heightM);
  const bmi = Math.round(rawBmi * 10) / 10;

  // WHO Detailed Categories
  let category = "Normal weight";
  let categoryColor = "#10b981"; // Emerald green

  if (bmi < 16.0) {
    category = "Severe Thinness";
    categoryColor = "#3b82f6";
  } else if (bmi < 17.0) {
    category = "Moderate Thinness";
    categoryColor = "#60a5fa";
  } else if (bmi < 18.5) {
    category = "Mild Thinness";
    categoryColor = "#93c5fd";
  } else if (bmi < 25.0) {
    category = "Normal weight";
    categoryColor = "#10b981";
  } else if (bmi < 30.0) {
    category = "Overweight (Pre-obese)";
    categoryColor = "#f59e0b";
  } else if (bmi < 35.0) {
    category = "Obese Class I";
    categoryColor = "#f97316";
  } else if (bmi < 40.0) {
    category = "Obese Class II";
    categoryColor = "#ef4444";
  } else {
    category = "Obese Class III (Severe)";
    categoryColor = "#b91c1c";
  }

  const prime = Math.round((bmi / 25) * 100) / 100;
  const ponderalIndex = Math.round((weightKg / Math.pow(heightM, 3)) * 10) / 10;

  // Normal BMI is 18.5 - 24.9
  const minNormalKg = Math.round(18.5 * (heightM * heightM) * 10) / 10;
  const maxNormalKg = Math.round(24.9 * (heightM * heightM) * 10) / 10;
  const minNormalLbs = Math.round(minNormalKg * 2.20462 * 10) / 10;
  const maxNormalLbs = Math.round(maxNormalKg * 2.20462 * 10) / 10;

  let weightDeltaToNormal = 0;
  if (weightKg < minNormalKg) {
    weightDeltaToNormal = Math.round((minNormalKg - weightKg) * 10) / 10; // gain needed (+)
  } else if (weightKg > maxNormalKg) {
    weightDeltaToNormal = Math.round((weightKg - maxNormalKg) * 10) / 10; // loss needed (-)
  }

  return {
    bmi,
    category,
    categoryColor,
    prime,
    ponderalIndex,
    healthyWeightRange: {
      minKg: minNormalKg,
      maxKg: maxNormalKg,
      minLbs: minNormalLbs,
      maxLbs: maxNormalLbs,
    },
    weightDeltaToNormal,
  };
}
// ── Calculator template definition (src/lib/calc) ────────────────────────────

const MEANING: Record<string, string> = {
  under: "Below the healthy range for your height. Gaining toward the range is usually advised; a doctor can check why.",
  normal: "In the healthy range for your height. BMI doesn't measure muscle or fat, so it's a starting point, not a diagnosis.",
  over: "Above the healthy range for your height. Waist size and activity matter too; small, steady changes help most.",
  obese: "Well above the healthy range for your height, which raises health risks. A doctor can help you plan safe changes.",
};

export const def: CalcDef = {
  fields: [
    { key: "height", label: "Height", type: "number", default: 170, min: 50, max: 272, units: [{ id: "cm", label: "cm", factor: 1 }, { id: "in", label: "in", factor: 2.54 }] },
    { key: "weight", label: "Weight", type: "number", default: 68, min: 2, max: 650, units: [{ id: "kg", label: "kg", factor: 1 }, { id: "lb", label: "lb", factor: 0.45359237 }] },
  ],
  compute: (v) => {
    const d = calculateDetailedBMI(v.weight as number, v.height as number);
    const band = d.bmi < 18.5 ? "under" : d.bmi < 25 ? "normal" : d.bmi < 30 ? "over" : "obese";
    const delta = d.weightDeltaToNormal;
    return {
      primary: { label: "Your BMI", value: num(d.bmi, 1), sub: d.category },
      scale: {
        min: 12,
        max: 42,
        value: d.bmi,
        bands: [
          { to: 18.5, label: "Under", color: "#60a5fa" },
          { to: 25, label: "Healthy", color: "#10b981" },
          { to: 30, label: "Over", color: "#f59e0b" },
          { to: 42, label: "Obese", color: "#ef4444" },
        ],
      },
      note: MEANING[band],
      rows: [
        { label: "Healthy weight for your height", value: `${num(d.healthyWeightRange.minKg, 1)}–${num(d.healthyWeightRange.maxKg, 1)} kg (${num(d.healthyWeightRange.minLbs, 0)}–${num(d.healthyWeightRange.maxLbs, 0)} lb)` },
        ...(delta ? [{ label: band === "under" ? "To reach the range, gain" : "To reach the range, lose", value: `${num(delta, 1)} kg (${num(delta * 2.20462, 0)} lb)` }] : []),
        { label: "BMI Prime", value: num(d.prime, 2) },
        { label: "Ponderal index", value: `${num(d.ponderalIndex, 1)} kg/m³` },
      ],
    };
  },
  formulas: ["\\text{BMI} = \\frac{\\text{weight (kg)}}{\\text{height (m)}^2}"],
  method: "Weight in kilograms divided by height in meters squared, with WHO adult categories. Imperial values are converted first.",
  disclaimer: "health",
  sources: [{ label: "WHO", url: "https://www.who.int/data/gho/data/themes/topics/topic-details/GHO/body-mass-index" }],
};
