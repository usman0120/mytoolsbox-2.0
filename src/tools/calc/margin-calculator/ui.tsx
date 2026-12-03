"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function MarginCalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.margin-calculator" title="Margin Calculator" />;
}
