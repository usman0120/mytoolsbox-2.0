import { err, money, num, pct, type CalcDef } from "@/lib/calc/types";
// Break-Even Analysis Engine

export interface BreakEvenResult {
  fixedCosts: number;
  variableCostPerUnit: number;
  sellingPricePerUnit: number;
  contributionMargin: number;
  contributionMarginRatio: number;
  breakEvenUnits: number;
  breakEvenRevenue: number;
  targetProfit: number;
  unitsForTargetProfit: number;
  revenueForTargetProfit: number;
  projectedUnits: number;
  marginOfSafetyUnits: number;
  marginOfSafetyRevenue: number;
  marginOfSafetyPercent: number;
  volumeSensitivity: {
    units: number;
    revenue: number;
    variableCost: number;
    fixedCost: number;
    totalCost: number;
    profit: number;
  }[];
}

export interface BreakEvenInput {
  fixedCosts: number;
  variableCostPerUnit: number;
  sellingPricePerUnit: number;
  targetProfit?: number;
  projectedUnits?: number;
}

export function calculateBreakEven(
  fixedCostsOrInput: number | BreakEvenInput,
  variableCostPerUnitOrUndefined?: number,
  sellingPricePerUnitOrUndefined?: number,
  targetProfitOrUndefined?: number
): BreakEvenResult {
  let fixedCosts: number;
  let variableCostPerUnit: number;
  let sellingPricePerUnit: number;
  let targetProfit = 0;
  let projectedUnits = 0;

  // Backward compatibility with calculateBreakEven(fixedCosts, variableCostPerUnit, sellingPricePerUnit, targetProfit)
  if (typeof fixedCostsOrInput === "number") {
    fixedCosts = Math.max(0, fixedCostsOrInput);
    variableCostPerUnit = Math.max(0, variableCostPerUnitOrUndefined || 0);
    sellingPricePerUnit = Math.max(0, sellingPricePerUnitOrUndefined || 0);
    targetProfit = Math.max(0, targetProfitOrUndefined || 0);
  } else {
    fixedCosts = Math.max(0, fixedCostsOrInput.fixedCosts || 0);
    variableCostPerUnit = Math.max(0, fixedCostsOrInput.variableCostPerUnit || 0);
    sellingPricePerUnit = Math.max(0, fixedCostsOrInput.sellingPricePerUnit || 0);
    targetProfit = Math.max(0, fixedCostsOrInput.targetProfit || 0);
    projectedUnits = Math.max(0, fixedCostsOrInput.projectedUnits || 0);
  }

  const contributionMargin = sellingPricePerUnit - variableCostPerUnit;
  const contributionMarginRatio = sellingPricePerUnit > 0
    ? (contributionMargin / sellingPricePerUnit) * 100
    : 0;

  const breakEvenUnits = contributionMargin > 0
    ? Math.ceil(fixedCosts / contributionMargin)
    : Infinity;

  const breakEvenRevenue = breakEvenUnits === Infinity
    ? Infinity
    : round(breakEvenUnits * sellingPricePerUnit);

  const unitsForTargetProfit = contributionMargin > 0
    ? Math.ceil((fixedCosts + targetProfit) / contributionMargin)
    : Infinity;

  const revenueForTargetProfit = unitsForTargetProfit === Infinity
    ? Infinity
    : round(unitsForTargetProfit * sellingPricePerUnit);

  // Margin of Safety calculation based on projected sales units
  const marginOfSafetyUnits = projectedUnits > 0 && breakEvenUnits !== Infinity
    ? Math.max(0, projectedUnits - breakEvenUnits)
    : 0;

  const marginOfSafetyRevenue = round(marginOfSafetyUnits * sellingPricePerUnit);
  const marginOfSafetyPercent = projectedUnits > 0
    ? round(((projectedUnits - (breakEvenUnits === Infinity ? 0 : breakEvenUnits)) / projectedUnits) * 100)
    : 0;

  // Sensitivity analysis table across multiple volume points
  const baseUnits = breakEvenUnits !== Infinity && breakEvenUnits > 0 ? breakEvenUnits : 1000;
  const volumeMultipliers = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
  const volumeSensitivity = volumeMultipliers.map(mult => {
    const units = Math.round(baseUnits * mult);
    const revenue = round(units * sellingPricePerUnit);
    const variableCost = round(units * variableCostPerUnit);
    const totalCost = round(fixedCosts + variableCost);
    const profit = round(revenue - totalCost);
    return {
      units,
      revenue,
      variableCost,
      fixedCost: fixedCosts,
      totalCost,
      profit,
    };
  });

  return {
    fixedCosts: round(fixedCosts),
    variableCostPerUnit: round(variableCostPerUnit),
    sellingPricePerUnit: round(sellingPricePerUnit),
    contributionMargin: round(contributionMargin),
    contributionMarginRatio: round(contributionMarginRatio),
    breakEvenUnits,
    breakEvenRevenue,
    targetProfit: round(targetProfit),
    unitsForTargetProfit,
    revenueForTargetProfit,
    projectedUnits,
    marginOfSafetyUnits,
    marginOfSafetyRevenue,
    marginOfSafetyPercent,
    volumeSensitivity,
  };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

// ── Calculator template definition (src/lib/calc) ────────────────────────────

export const def: CalcDef = {
  fields: [
    { key: "fixed", label: "Fixed costs", type: "number", default: 10000, min: 0, help: "Costs that stay the same however much you sell: rent, salaries, software." },
    { key: "price", label: "Selling price per unit", type: "number", default: 50, min: 0.01 },
    { key: "variable", label: "Variable cost per unit", type: "number", default: 20, min: 0, help: "What each extra unit costs you: materials, packaging, fees." },
    { key: "target", label: "Profit goal", type: "number", optional: true, min: 0 },
    { key: "projected", label: "Units you expect to sell", type: "number", optional: true, min: 0 },
  ],
  compute: (v) => {
    const price = v.price as number;
    const variable = v.variable as number;
    if (price <= variable) return err("The selling price must be higher than the variable cost per unit, or you never break even.");
    const r = calculateBreakEven({
      fixedCosts: v.fixed as number,
      variableCostPerUnit: variable,
      sellingPricePerUnit: price,
      targetProfit: (v.target as number | null) ?? 0,
      projectedUnits: (v.projected as number | null) ?? 0,
    });
    const rows = [
      { label: "Break-even revenue", value: money(r.breakEvenRevenue, 2) },
      { label: "Profit per unit", value: money(r.contributionMargin, 2) },
      { label: "Contribution margin", value: pct(r.contributionMarginRatio, 1) },
    ];
    if (v.target) rows.push({ label: `Units for a ${money(v.target as number)} profit`, value: num(r.unitsForTargetProfit, 0) }, { label: "Revenue for that profit", value: money(r.revenueForTargetProfit, 2) });
    if (v.projected) rows.push({ label: "Margin of safety", value: `${num(r.marginOfSafetyUnits, 0)} units (${pct(r.marginOfSafetyPercent, 1)})` });
    return {
      primary: { label: "Break-even point", value: `${num(r.breakEvenUnits, 0)} units` },
      rows,
      chart: { kind: "line", labels: r.volumeSensitivity.map((s) => num(s.units, 0)), series: [{ name: "Revenue", values: r.volumeSensitivity.map((s) => s.revenue) }, { name: "Total cost", values: r.volumeSensitivity.map((s) => s.totalCost) }], format: "money" },
      table: { head: ["Units", "Revenue", "Total cost", "Profit"], rows: r.volumeSensitivity.map((s) => [num(s.units, 0), money(s.revenue), money(s.totalCost), money(s.profit)]), caption: "Around the break-even point" },
      note: r.breakEvenUnits > 0 ? `Sell ${num(r.breakEvenUnits, 0)} units and you cover all costs. Every unit after that adds ${money(r.contributionMargin, 2)} of profit.` : undefined,
    };
  },
  formulas: ["\\text{Break-even units} = \\frac{\\text{fixed costs}}{\\text{price} - \\text{variable cost}}"],
  method: "Each unit contributes its price minus its variable cost toward fixed costs. Fixed costs divided by that contribution, rounded up to a whole unit, is the break-even volume.",
  disclaimer: "finance",
};
