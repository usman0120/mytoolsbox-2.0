"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function PercentageCalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.percentage-calculator" title="Percentage Calculator" />;
}
