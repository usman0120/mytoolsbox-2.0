import { money, pct, type CalcDef } from "@/lib/calc/types";
// Profit Calculator & P&L Statement Engine

export interface ProfitResult {
  currency: string;
  revenue: number;
  cogs: number;
  grossProfit: number;
  grossMargin: number;
  operatingExpenses: number;
  operatingProfit: number; // EBITDA
  operatingMargin: number;
  interestExpense: number;
  preTaxProfit: number; // EBT
  taxRate: number;
  taxAmount: number;
  netProfit: number;
  netMargin: number;
  breakEvenRevenue: number;
  expenseRatio: number;
}

export interface ProfitInput {
  currency?: string;
  revenue: number;
  cogs?: number;
  salaries?: number;
  marketing?: number;
  rentUtilities?: number;
  otherOpex?: number;
  interestExpense?: number;
  taxRate?: number;
}

export function calculateProfit(
  revenueOrInput: number | ProfitInput,
  fixedCostsOrUndefined?: number,
  variableCostsOrUndefined?: number,
  taxRateOrUndefined?: number
): ProfitResult {
  // Backward compatibility with previous signature: calculateProfit(revenue, fixedCosts, variableCosts, taxRate)
  let input: ProfitInput;
  if (typeof revenueOrInput === "number") {
    const fixed = fixedCostsOrUndefined || 0;
    const variable = variableCostsOrUndefined || 0;
    input = {
      currency: "$",
      revenue: revenueOrInput,
      cogs: variable,
      otherOpex: fixed,
      taxRate: taxRateOrUndefined || 0,
    };
  } else {
    input = revenueOrInput;
  }

  const currency = input.currency || "$";
  const revenue = Math.max(0, input.revenue || 0);
  const cogs = Math.max(0, input.cogs || 0);

  // Gross Profit
  const grossProfit = revenue - cogs;
  const grossMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;

  // Operating Expenses (OpEx)
  const salaries = Math.max(0, input.salaries || 0);
  const marketing = Math.max(0, input.marketing || 0);
  const rentUtilities = Math.max(0, input.rentUtilities || 0);
  const otherOpex = Math.max(0, input.otherOpex || 0);
  const operatingExpenses = salaries + marketing + rentUtilities + otherOpex;

  // Operating Profit (EBITDA/EBIT)
  const operatingProfit = grossProfit - operatingExpenses;
  const operatingMargin = revenue > 0 ? (operatingProfit / revenue) * 100 : 0;

  // Interest
  const interestExpense = Math.max(0, input.interestExpense || 0);
  const preTaxProfit = operatingProfit - interestExpense;

  // Tax
  const taxRate = Math.max(0, Math.min(100, input.taxRate || 0));
  const taxAmount = preTaxProfit > 0 ? (preTaxProfit * taxRate) / 100 : 0;

  // Net Profit
  const netProfit = preTaxProfit - taxAmount;
  const netMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  // Total Costs & Break-even
  const totalCosts = cogs + operatingExpenses + interestExpense;
  const breakEvenRevenue = grossMargin > 0 ? operatingExpenses / (grossMargin / 100) : 0;
  const expenseRatio = revenue > 0 ? (totalCosts / revenue) * 100 : 0;

  return {
    currency,
    revenue: round(revenue),
    cogs: round(cogs),
    grossProfit: round(grossProfit),
    grossMargin: round(grossMargin),
    operatingExpenses: round(operatingExpenses),
    operatingProfit: round(operatingProfit),
    operatingMargin: round(operatingMargin),
    interestExpense: round(interestExpense),
    preTaxProfit: round(preTaxProfit),
    taxRate: round(taxRate),
    taxAmount: round(taxAmount),
    netProfit: round(netProfit),
    netMargin: round(netMargin),
    breakEvenRevenue: round(breakEvenRevenue),
    expenseRatio: round(expenseRatio),
  };
}

function round(val: number): number {
  return Math.round(val * 100) / 100;
}

// ── Calculator template definition (src/lib/calc) ────────────────────────────

export const def: CalcDef = {
  fields: [
    { key: "revenue", label: "Revenue", type: "number", default: 120000, min: 0, help: "Total sales for the period." },
    { key: "cogs", label: "Cost of goods sold", type: "number", default: 50000, min: 0, help: "Direct cost of what you sold." },
    { key: "salaries", label: "Salaries and wages", type: "number", optional: true, default: 25000, min: 0 },
    { key: "marketing", label: "Marketing", type: "number", optional: true, default: 5000, min: 0 },
    { key: "rent", label: "Rent and utilities", type: "number", optional: true, default: 8000, min: 0 },
    { key: "other", label: "Other operating costs", type: "number", optional: true, min: 0 },
    { key: "interest", label: "Interest paid", type: "number", optional: true, min: 0 },
    { key: "taxRate", label: "Tax rate", type: "number", optional: true, default: 21, suffix: "%", min: 0, max: 100 },
  ],
  compute: (v) => {
    const n = (k: string) => (v[k] as number | null) ?? 0;
    const r = calculateProfit({ revenue: v.revenue as number, cogs: v.cogs as number, salaries: n("salaries"), marketing: n("marketing"), rentUtilities: n("rent"), otherOpex: n("other"), interestExpense: n("interest"), taxRate: n("taxRate") });
    const rows: [string, number, number | null][] = [
      ["Revenue", r.revenue, null],
      ["Cost of goods sold", -r.cogs, null],
      ["Gross profit", r.grossProfit, r.grossMargin],
      ["Operating costs", -r.operatingExpenses, null],
      ["Operating profit", r.operatingProfit, r.operatingMargin],
      ["Interest", -r.interestExpense, null],
      ["Profit before tax", r.preTaxProfit, null],
      ["Tax", -r.taxAmount, null],
      ["Net profit", r.netProfit, r.netMargin],
    ];
    return {
      primary: { label: "Net profit", value: money(r.netProfit, 2), sub: `${pct(r.netMargin, 1)} of revenue` },
      rows: [
        { label: "Gross profit", value: `${money(r.grossProfit, 2)} (${pct(r.grossMargin, 1)})` },
        { label: "Operating profit", value: `${money(r.operatingProfit, 2)} (${pct(r.operatingMargin, 1)})` },
        { label: "Total costs as a share of revenue", value: pct(r.expenseRatio, 1) },
        { label: "Revenue needed to break even", value: money(r.breakEvenRevenue, 2) },
      ],
      table: { head: ["Line", "Amount", "Margin"], rows: rows.map(([l, a, m]) => [l, money(a, 2), m === null ? "" : pct(m, 1)]), caption: "Profit and loss statement" },
      note: r.netProfit < 0 ? "Costs are higher than revenue, so this period is a loss." : undefined,
    };
  },
  formulas: ["\\text{Net profit} = (\\text{revenue} - \\text{COGS} - \\text{operating costs} - \\text{interest})\\times(1 - t)"],
  method: "Gross profit is revenue minus the direct cost of what you sold. Operating profit takes off running costs, then interest. Tax at your rate applies only when there is a profit before tax.",
  disclaimer: "finance",
};
