import { money, num, pct, type CalcDef } from "@/lib/calc/types";
// Return on Investment (ROI) & CAGR Engine

export interface ROIResult {
  initialInvestment: number;
  totalContributions: number;
  totalInvested: number;
  finalValue: number;
  netReturn: number;
  roiPercent: number;
  annualizedROI: number; // CAGR
  realROI: number; // Inflation-adjusted ROI
  years: number;
  isProfit: boolean;
  yearlySchedule: {
    year: number;
    investedPrincipal: number;
    endingValue: number;
    accumulatedGain: number;
  }[];
}

export interface ROIInput {
  initialInvestment: number;
  finalValue: number;
  years?: number;
  annualContribution?: number;
  inflationRate?: number;
}

export function calculateROI(
  initialOrInput: number | ROIInput,
  finalValueOrUndefined?: number,
  yearsOrUndefined?: number
): ROIResult {
  let initialInvestment: number;
  let finalValue: number;
  let years = 1;
  let annualContribution = 0;
  let inflationRate = 0;

  // Backward compatibility with calculateROI(initialInvestment, finalValue, years)
  if (typeof initialOrInput === "number") {
    initialInvestment = Math.max(0, initialOrInput);
    finalValue = Math.max(0, finalValueOrUndefined || 0);
    years = Math.max(0.1, yearsOrUndefined || 1);
  } else {
    initialInvestment = Math.max(0, initialOrInput.initialInvestment || 0);
    finalValue = Math.max(0, initialOrInput.finalValue || 0);
    years = Math.max(0.1, initialOrInput.years || 1);
    annualContribution = Math.max(0, initialOrInput.annualContribution || 0);
    inflationRate = Math.max(0, initialOrInput.inflationRate || 0);
  }

  const totalContributions = annualContribution * Math.floor(years);
  const totalInvested = initialInvestment + totalContributions;
  const netReturn = finalValue - totalInvested;

  // Simple Total ROI
  const roiPercent = totalInvested > 0 ? (netReturn / totalInvested) * 100 : 0;

  // Annualized ROI / CAGR
  // CAGR = (Final Value / Total Invested)^(1 / years) - 1
  let annualizedROI = 0;
  if (totalInvested > 0 && finalValue > 0 && years > 0) {
    annualizedROI = (Math.pow(finalValue / totalInvested, 1 / years) - 1) * 100;
  }

  // Real ROI (Fisher equation: (1 + nominal) / (1 + inflation) - 1)
  const nominalFrac = roiPercent / 100;
  const inflationFrac = Math.pow(1 + inflationRate / 100, years) - 1;
  const realROI = inflationFrac > -1 ? ((1 + nominalFrac) / (1 + inflationFrac) - 1) * 100 : roiPercent;

  // Year-by-year trajectory
  const yearlySchedule = [];
  const wholeYears = Math.min(50, Math.ceil(years));
  const cagrFrac = annualizedROI / 100;

  let currentPrincipal = initialInvestment;
  for (let y = 1; y <= wholeYears; y++) {
    currentPrincipal += annualContribution;
    const estValue = totalInvested > 0 ? (currentPrincipal / totalInvested) * finalValue * Math.pow(1 + (cagrFrac / 2), (y - wholeYears) / wholeYears) : 0;
    yearlySchedule.push({
      year: y,
      investedPrincipal: round(currentPrincipal),
      endingValue: round(y === wholeYears ? finalValue : Math.max(0, estValue)),
      accumulatedGain: round((y === wholeYears ? finalValue : estValue) - currentPrincipal),
    });
  }

  return {
    initialInvestment: round(initialInvestment),
    totalContributions: round(totalContributions),
    totalInvested: round(totalInvested),
    finalValue: round(finalValue),
    netReturn: round(netReturn),
    roiPercent: round(roiPercent),
    annualizedROI: round(annualizedROI),
    realROI: round(realROI),
    years: round(years),
    isProfit: netReturn >= 0,
    yearlySchedule,
  };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

// ── Calculator template definition (src/lib/calc) ────────────────────────────

export const def: CalcDef = {
  fields: [
    { key: "initial", label: "Amount invested", type: "number", default: 10000, min: 0.01 },
    { key: "final", label: "Final value", type: "number", default: 15000, min: 0 },
    { key: "years", label: "Time held", type: "number", default: 3, suffix: "yrs", min: 0.1, max: 100 },
    { key: "contribution", label: "Added each year", type: "number", optional: true, min: 0, help: "Extra money you put in every year." },
    { key: "inflation", label: "Yearly inflation", type: "number", optional: true, suffix: "%", min: 0, max: 100, help: "Leave blank to skip the inflation-adjusted figure." },
  ],
  compute: (v) => {
    const infl = (v.inflation as number | null) ?? 0;
    const r = calculateROI({ initialInvestment: v.initial as number, finalValue: v.final as number, years: v.years as number, annualContribution: (v.contribution as number | null) ?? 0, inflationRate: infl });
    const rows = [
      { label: "Total invested", value: money(r.totalInvested, 2) },
      { label: "Net gain", value: money(r.netReturn, 2) },
      { label: "Annualized return (CAGR)", value: pct(r.annualizedROI, 2) },
    ];
    if (infl > 0) rows.push({ label: "Return after inflation", value: pct(r.realROI, 2) });
    return {
      primary: { label: "Return on investment", value: pct(r.roiPercent, 2), sub: r.isProfit ? "A gain" : "A loss" },
      rows,
      note: `Your ${money(r.totalInvested)} grew to ${money(r.finalValue)} over ${num(r.years, 1)} years, about ${pct(r.annualizedROI, 2)} a year.`,
    };
  },
  formulas: ["\\text{ROI} = \\frac{\\text{final value} - \\text{invested}}{\\text{invested}}", "\\text{CAGR} = \\left(\\frac{\\text{final value}}{\\text{invested}}\\right)^{1/t} - 1"],
  method: "ROI is the gain as a share of everything you put in, including yearly additions. CAGR spreads that growth into one steady yearly rate. The inflation figure shrinks the return by the price rise over the same period.",
  disclaimer: "finance",
};
