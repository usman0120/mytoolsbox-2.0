"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function ROICalculatorEngine() {
  return <CalcTemplate def={def} toolId="calc.roi-calculator" title="ROI Calculator" />;
}
