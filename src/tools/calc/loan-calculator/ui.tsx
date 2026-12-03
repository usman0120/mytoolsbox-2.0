"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function LoanCalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.loan-calculator" title="Loan Calculator" />;
}
