import { describe, expect, it } from "vitest";
import type { CalcDef, CalcResult, Values } from "./types";
import { def as breakEven } from "../../tools/calc/break-even-calculator/engine";
import { def as loan } from "../../tools/calc/loan-calculator/engine";
import { def as margin } from "../../tools/calc/margin-calculator/engine";
import { def as percentage } from "../../tools/calc/percentage-calculator/engine";
import { def as profit } from "../../tools/calc/profit-calculator/engine";
import { def as roi } from "../../tools/calc/roi-calculator/engine";
import { def as salary } from "../../tools/calc/salary-calculator/engine";
import { def as tax } from "../../tools/calc/tax-calculator/engine";
import { def as age } from "../../tools/calc/age-calculator/engine";
import { def as currency } from "../../tools/calc/currency-converter/engine";

const run = (d: CalcDef, v: Values) => d.compute(v) as CalcResult;
const isErr = (d: CalcDef, v: Values) => "error" in d.compute(v);

describe("business and money defs", () => {
  it("finds the break-even volume", () => {
    const r = run(breakEven, { fixed: 10000, price: 50, variable: 20, target: null, projected: null });
    expect(r.primary.value).toBe("334 units");
    expect(isErr(breakEven, { fixed: 1, price: 10, variable: 10, target: null, projected: null })).toBe(true);
  });

  it("amortises a loan and shows extra-payment savings", () => {
    const r = run(loan, { amount: 25000, rate: 7, years: 5, extra: null });
    expect(r.primary.value).toBe("495.03");
    const e = run(loan, { amount: 25000, rate: 7, years: 5, extra: 200 });
    expect(e.rows!.some((x) => x.label === "Months saved")).toBe(true);
  });

  it("separates margin from markup", () => {
    const r = run(margin, { mode: "known", cost: 60, price: 100, percent: 40 });
    expect(r.primary.value).toBe("40%");
    expect(r.primary.sub).toBe("Markup 66.67%");
    expect(run(margin, { mode: "margin", cost: 60, price: 0, percent: 40 }).primary.value).toBe("100.00");
    expect(isErr(margin, { mode: "margin", cost: 60, price: 0, percent: 100 })).toBe(true);
  });

  it("covers every percentage question", () => {
    const p = (mode: string, a: number, b: number) => run(percentage, { mode, a, b }).primary.value;
    expect(p("percentOf", 25, 200)).toBe("50");
    expect(p("isWhatPercent", 50, 200)).toBe("25%");
    expect(p("percentChange", 100, 150)).toBe("+50%");
    expect(p("addPercent", 20, 100)).toBe("120");
    expect(p("subtractPercent", 20, 100)).toBe("80");
    expect(p("fractionToPercent", 3, 4)).toBe("75%");
    expect(isErr(percentage, { mode: "isWhatPercent", a: 1, b: 0 })).toBe(true);
    expect(isErr(percentage, { mode: "percentChange", a: 0, b: 1 })).toBe(true);
  });

  it("builds a profit and loss statement", () => {
    const r = run(profit, { revenue: 100000, cogs: 40000, salaries: 20000, marketing: null, rent: null, other: null, interest: null, taxRate: 25 });
    expect(r.primary.value).toBe("30,000.00");
  });

  it("computes ROI and CAGR", () => {
    const r = run(roi, { initial: 10000, final: 15000, years: 3, contribution: null, inflation: null });
    expect(r.primary.value).toBe("50%");
    expect(r.rows!.find((x) => x.label.startsWith("Annualized"))!.value).toBe("14.47%");
  });

  it("converts a salary to take-home pay", () => {
    const r = run(salary, { amount: 100000, period: "annual", hours: 40, overtime: null, weeks: 52, federal: 20, state: 0, k401: null, health: null, otherDed: null });
    // 100,000 less 20,000 federal, 6,200 Social Security, 1,450 Medicare.
    expect(r.primary.value).toBe("72,350");
  });

  it("applies progressive brackets", () => {
    const r = run(tax, { income: 50000, status: "single", deduction: "standard", custom: null, state: null, fica: "no" });
    // Taxable 35,400: 1,160 at 10% + 2,856 at 12% (rounded to the cent).
    expect(r.primary.value).toBe("4,016");
    expect(isErr(tax, { income: 50000, status: "single", deduction: "custom", custom: null, state: null, fica: "no" })).toBe(true);
  });

  it("counts an exact age", () => {
    const r = run(age, { birth: "2000-02-29", asOf: "2024-03-01" });
    expect(r.primary.value).toBe("24 years");
    expect(isErr(age, { birth: "2030-01-01", asOf: "2024-03-01" })).toBe(true);
  });

  it("converts currencies through the dollar", () => {
    const r = run(currency, { amount: 100, from: "USD", to: "EUR" });
    expect(r.primary.value).toBe("92 EUR");
  });
});
