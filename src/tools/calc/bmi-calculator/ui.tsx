"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function BMICalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.bmi-calculator" title="BMI Calculator" />;
}
