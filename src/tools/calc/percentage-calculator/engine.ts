import { err, num, type CalcDef } from "@/lib/calc/types";
export type PercentageMode =
  | "percentOf"
  | "isWhatPercent"
  | "percentChange"
  | "addPercent"
  | "subtractPercent"
  | "fractionToPercent";

export interface PercentageResult {
  value: number;
  formatted: string;
  formula: string;
  explanation: string;
  difference?: number;
}

export function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return (value / total) * 100;
}

export function percentageOf(percent: number, total: number): number {
  return (percent / 100) * total;
}

export function percentageChange(from: number, to: number): number {
  if (from === 0) return 0;
  return ((to - from) / from) * 100;
}

export function calculatePercentageComprehensive(
  mode: PercentageMode,
  val1: number,
  val2: number
): PercentageResult {
  switch (mode) {
    case "percentOf": {
      // What is val1% of val2?
      const res = (val1 / 100) * val2;
      return {
        value: res,
        formatted: `${res.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
        formula: `(${val1} ÷ 100) × ${val2} = ${res}`,
        explanation: `${val1}% of ${val2} is ${res}`,
      };
    }

    case "isWhatPercent": {
      // val1 is what % of val2?
      if (val2 === 0) {
        return {
          value: 0,
          formatted: "0%",
          formula: `(${val1} ÷ 0) × 100 (Undefined)`,
          explanation: "Division by zero is undefined.",
        };
      }
      const pct = (val1 / val2) * 100;
      return {
        value: pct,
        formatted: `${pct.toLocaleString(undefined, { maximumFractionDigits: 4 })}%`,
        formula: `(${val1} ÷ ${val2}) × 100 = ${pct.toFixed(2)}%`,
        explanation: `${val1} is ${pct.toFixed(2)}% of ${val2}`,
      };
    }

    case "percentChange": {
      // % change from val1 to val2
      if (val1 === 0) {
        return {
          value: 0,
          formatted: "0%",
          formula: `((${val2} - 0) ÷ 0) × 100 (Undefined)`,
          explanation: "Cannot compute percentage change from zero baseline.",
        };
      }
      const diff = val2 - val1;
      const pct = (diff / Math.abs(val1)) * 100;
      const direction = pct >= 0 ? "increase" : "decrease";
      return {
        value: pct,
        difference: diff,
        formatted: `${pct >= 0 ? "+" : ""}${pct.toLocaleString(undefined, { maximumFractionDigits: 4 })}%`,
        formula: `((${val2} - ${val1}) ÷ |${val1}|) × 100 = ${pct.toFixed(2)}%`,
        explanation: `From ${val1} to ${val2} represents a ${Math.abs(pct).toFixed(2)}% ${direction} (${diff >= 0 ? `+${diff}` : diff}).`,
      };
    }

    case "addPercent": {
      // Add val1% to val2 (e.g. Tax/Tip/Markup)
      const increaseAmount = (val1 / 100) * val2;
      const total = val2 + increaseAmount;
      return {
        value: total,
        difference: increaseAmount,
        formatted: `${total.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
        formula: `${val2} + (${val1}% of ${val2}) = ${total}`,
        explanation: `Adding ${val1}% (+${increaseAmount.toFixed(2)}) to ${val2} equals ${total.toFixed(2)}`,
      };
    }

    case "subtractPercent": {
      // Subtract val1% from val2 (e.g. Discount/Sale)
      const discountAmount = (val1 / 100) * val2;
      const finalPrice = val2 - discountAmount;
      return {
        value: finalPrice,
        difference: discountAmount,
        formatted: `${finalPrice.toLocaleString(undefined, { maximumFractionDigits: 4 })}`,
        formula: `${val2} - (${val1}% of ${val2}) = ${finalPrice}`,
        explanation: `Subtracting ${val1}% (-${discountAmount.toFixed(2)}) from ${val2} leaves ${finalPrice.toFixed(2)}`,
      };
    }

    case "fractionToPercent": {
      // Fraction val1 / val2 to %
      if (val2 === 0) {
        return {
          value: 0,
          formatted: "0%",
          formula: `${val1} / 0 = undefined`,
          explanation: "Denominator cannot be zero.",
        };
      }
      const pct = (val1 / val2) * 100;
      return {
        value: pct,
        formatted: `${pct.toLocaleString(undefined, { maximumFractionDigits: 4 })}%`,
        formula: `(${val1} ÷ ${val2}) × 100 = ${pct.toFixed(2)}%`,
        explanation: `${val1}/${val2} converts to ${pct.toFixed(2)}% (decimal: ${(val1 / val2).toFixed(4)})`,
      };
    }
  }
}

// ── Calculator template definition (src/lib/calc) ────────────────────────────

const MODES: [PercentageMode, string, string][] = [
  ["percentOf", "What is A% of B?", "\\frac{A}{100} \\times B"],
  ["isWhatPercent", "A is what percent of B?", "\\frac{A}{B} \\times 100"],
  ["percentChange", "Percent change from A to B", "\\frac{B - A}{|A|} \\times 100"],
  ["addPercent", "Add A% to B", "B \\times \\left(1 + \\frac{A}{100}\\right)"],
  ["subtractPercent", "Subtract A% from B", "B \\times \\left(1 - \\frac{A}{100}\\right)"],
  ["fractionToPercent", "Fraction A/B as a percent", "\\frac{A}{B} \\times 100"],
];

export const def: CalcDef = {
  fields: [
    { key: "mode", label: "Calculate", type: "select", default: "percentOf", options: MODES.map((m) => [m[0], m[1]] as [string, string]) },
    { key: "a", label: "A", type: "number", default: 15, help: "The first number in the question." },
    { key: "b", label: "B", type: "number", default: 200, help: "The second number in the question." },
  ],
  compute: (v) => {
    const mode = v.mode as PercentageMode;
    const a = v.a as number, b = v.b as number;
    if ((mode === "isWhatPercent" || mode === "fractionToPercent") && b === 0) return err("B can't be zero here, because you can't divide by zero.");
    if (mode === "percentChange" && a === 0) return err("A can't be zero here, because the change is measured against it.");
    const r = calculatePercentageComprehensive(mode, a, b);
    const isPct = mode === "isWhatPercent" || mode === "percentChange" || mode === "fractionToPercent";
    const label = mode === "percentChange" ? "Change" : isPct ? "Percentage" : "Result";
    const rows = [{ label: "Working", value: r.formula }];
    if (r.difference !== undefined) rows.push({ label: mode === "percentChange" ? "Difference" : mode === "addPercent" ? "Amount added" : "Amount taken off", value: num(r.difference, 4) });
    return {
      primary: { label, value: isPct ? `${mode === "percentChange" && r.value > 0 ? "+" : ""}${num(r.value, 4)}%` : num(r.value, 4) },
      rows,
      note: r.explanation,
    };
  },
  formulas: ["\\text{part} = \\frac{\\text{percent}}{100} \\times \\text{whole}"],
  method: "Percent means per hundred. Pick the question that matches yours and enter A and B in the order it is written; the working shows the exact sum.",
};
