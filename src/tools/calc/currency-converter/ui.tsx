"use client";

import { CalcTemplate } from "@/components/calc/calc-template";
import { def } from "./engine";

export function CurrencyConverterEngine() {
  return <CalcTemplate def={def} toolId="calc.currency-converter" title="Currency Converter" />;
}
