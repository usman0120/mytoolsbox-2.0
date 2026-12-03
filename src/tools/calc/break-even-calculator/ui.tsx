"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function BreakEvenCalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.break-even-calculator" title="Break-Even Calculator" />;
}
