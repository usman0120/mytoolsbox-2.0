import { money, num, pct, type CalcDef } from "@/lib/calc/types";
export interface AmortizationRow {
  period: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface DetailedLoanResult {
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  principalRatio: number;
  interestRatio: number;
  totalPeriods: number;
  annualSchedule: {
    year: number;
    principalPaid: number;
    interestPaid: number;
    remainingBalance: number;
  }[];
  monthlySchedule: AmortizationRow[];
}

export function calculateLoan(
  principal: number,
  annualRate: number,
  years: number
): { monthlyPayment: number; totalPayment: number; totalInterest: number } {
  const monthlyRate = annualRate / 100 / 12;
  const months = years * 12;

  if (monthlyRate === 0) {
    return {
      monthlyPayment: Math.round((principal / months) * 100) / 100,
      totalPayment: principal,
      totalInterest: 0,
    };
  }

  const monthlyPayment =
    (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
    (Math.pow(1 + monthlyRate, months) - 1);

  const totalPayment = monthlyPayment * months;
  const totalInterest = totalPayment - principal;

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
  };
}

export function calculateDetailedLoan(
  principal: number,
  annualRate: number,
  years: number,
  extraMonthlyPayment: number = 0
): DetailedLoanResult {
  const monthlyRate = annualRate / 100 / 12;
  const totalMonths = years * 12;

  let baseMonthlyPayment = 0;
  if (monthlyRate === 0) {
    baseMonthlyPayment = principal / totalMonths;
  } else {
    baseMonthlyPayment =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) /
      (Math.pow(1 + monthlyRate, totalMonths) - 1);
  }

  const effectiveMonthlyPayment = baseMonthlyPayment + extraMonthlyPayment;

  let balance = principal;
  let totalInterest = 0;
  let totalPayment = 0;
  const monthlySchedule: AmortizationRow[] = [];

  const annualSchedule: {
    year: number;
    principalPaid: number;
    interestPaid: number;
    remainingBalance: number;
  }[] = [];

  let currentYearPrincipal = 0;
  let currentYearInterest = 0;
  let period = 1;

  while (balance > 0.01 && period <= totalMonths * 2) {
    const interest = balance * monthlyRate;
    let principalPaid = effectiveMonthlyPayment - interest;

    if (principalPaid > balance) {
      principalPaid = balance;
    }

    const actualPayment = principalPaid + interest;
    balance -= principalPaid;
    totalInterest += interest;
    totalPayment += actualPayment;

    currentYearPrincipal += principalPaid;
    currentYearInterest += interest;

    monthlySchedule.push({
      period,
      payment: Math.round(actualPayment * 100) / 100,
      principal: Math.round(principalPaid * 100) / 100,
      interest: Math.round(interest * 100) / 100,
      balance: Math.max(0, Math.round(balance * 100) / 100),
    });

    if (period % 12 === 0 || balance <= 0.01) {
      annualSchedule.push({
        year: Math.ceil(period / 12),
        principalPaid: Math.round(currentYearPrincipal * 100) / 100,
        interestPaid: Math.round(currentYearInterest * 100) / 100,
        remainingBalance: Math.max(0, Math.round(balance * 100) / 100),
      });
      currentYearPrincipal = 0;
      currentYearInterest = 0;
    }

    if (balance <= 0.01) break;
    period++;
  }

  const principalRatio = Math.round((principal / totalPayment) * 100);
  const interestRatio = 100 - principalRatio;

  return {
    monthlyPayment: Math.round(baseMonthlyPayment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    principalRatio,
    interestRatio,
    totalPeriods: monthlySchedule.length,
    annualSchedule,
    monthlySchedule,
  };
}

// ── Calculator template definition (src/lib/calc) ────────────────────────────

export const def: CalcDef = {
  fields: [
    { key: "amount", label: "Loan amount", type: "number", default: 25000, min: 1 },
    { key: "rate", label: "Interest rate", type: "number", default: 7, suffix: "%", min: 0, max: 60, help: "Annual rate" },
    { key: "years", label: "Loan term", type: "number", default: 5, suffix: "yrs", min: 0.25, max: 50 },
    { key: "extra", label: "Extra payment each month", type: "number", optional: true, min: 0, help: "Paying extra shortens the loan and cuts interest." },
  ],
  compute: (v) => {
    const years = Math.round((v.years as number) * 12) / 12;
    const extra = (v.extra as number | null) ?? 0;
    const r = calculateDetailedLoan(v.amount as number, v.rate as number, years, extra);
    const base = calculateDetailedLoan(v.amount as number, v.rate as number, years, 0);
    const rows = [
      { label: "Total interest", value: money(r.totalInterest, 2) },
      { label: "Total of payments", value: money(r.totalPayment, 2) },
      { label: "Interest share of total", value: pct(r.interestRatio, 0) },
      { label: "Number of payments", value: num(r.totalPeriods, 0) },
    ];
    if (extra > 0) rows.push({ label: "Interest saved with extra payments", value: money(base.totalInterest - r.totalInterest, 2) }, { label: "Months saved", value: num(base.totalPeriods - r.totalPeriods, 0) });
    return {
      primary: { label: "Monthly payment", value: money(r.monthlyPayment + extra, 2), sub: extra > 0 ? `${money(r.monthlyPayment, 2)} + ${money(extra, 2)} extra` : undefined },
      rows,
      chart: { kind: "bars", labels: r.annualSchedule.map((a) => String(a.year)), series: [{ name: "Principal", values: r.annualSchedule.map((a) => a.principalPaid) }, { name: "Interest", values: r.annualSchedule.map((a) => a.interestPaid) }], format: "money" },
      table: { head: ["Year", "Principal", "Interest", "Balance"], rows: r.annualSchedule.map((a) => [String(a.year), money(a.principalPaid), money(a.interestPaid), money(a.remainingBalance)]), caption: "Yearly breakdown" },
    };
  },
  formulas: ["M = P\\,\\frac{r(1+r)^n}{(1+r)^n - 1}"],
  method: "P is the amount borrowed, r the monthly rate (annual rate ÷ 12) and n the number of monthly payments. Each payment first covers that month's interest; the rest reduces the balance.",
  disclaimer: "finance",
};
