"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function TaxCalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.tax-calculator" title="Tax Calculator" />;
}
