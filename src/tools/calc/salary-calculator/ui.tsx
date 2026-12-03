"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function SalaryCalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.salary-calculator" title="Salary Calculator" />;
}
