import { err, money, num, pct, type CalcDef } from "@/lib/calc/types";
// Margin & Markup Calculator Engine

export interface MarginResult {
  cost: number;
  sellingPrice: number;
  grossProfit: number;
  grossMarginPercent: number;
  markup: number;
  markupPercent: number;
  profitMultiplier: number;
}

export interface PricingTier {
  marginPercent: number;
  sellingPrice: number;
  markupPercent: number;
  profit: number;
}

export function calculateMargin(cost: number, sellingPrice: number): MarginResult {
  const safeCost = Math.max(0, cost);
  const safePrice = Math.max(0, sellingPrice);

  const grossProfit = safePrice - safeCost;
  const markup = grossProfit;
  const markupPercent = safeCost > 0 ? (markup / safeCost) * 100 : 0;
  const grossMarginPercent = safePrice > 0 ? (grossProfit / safePrice) * 100 : 0;
  const profitMultiplier = safeCost > 0 ? safePrice / safeCost : 0;

  return {
    cost: round(safeCost),
    sellingPrice: round(safePrice),
    grossProfit: round(grossProfit),
    grossMarginPercent: round(grossMarginPercent),
    markup: round(markup),
    markupPercent: round(markupPercent),
    profitMultiplier: round(profitMultiplier),
  };
}

export function calculateSellingPriceFromMargin(cost: number, targetMarginPercent: number): MarginResult {
  const safeCost = Math.max(0, cost);
  const marginFrac = Math.min(0.9999, Math.max(0, targetMarginPercent / 100));
  const sellingPrice = marginFrac < 1 ? safeCost / (1 - marginFrac) : safeCost;

  return calculateMargin(safeCost, sellingPrice);
}

export function calculateSellingPriceFromMarkup(cost: number, targetMarkupPercent: number): MarginResult {
  const safeCost = Math.max(0, cost);
  const markupFrac = Math.max(0, targetMarkupPercent / 100);
  const sellingPrice = safeCost * (1 + markupFrac);

  return calculateMargin(safeCost, sellingPrice);
}

export function calculateCostFromPrice(sellingPrice: number, marginPercent: number): MarginResult {
  const safePrice = Math.max(0, sellingPrice);
  const marginFrac = Math.min(1, Math.max(0, marginPercent / 100));
  const allowableCost = safePrice * (1 - marginFrac);

  return calculateMargin(allowableCost, safePrice);
}

export function generatePricingTiers(cost: number, margins: number[] = [10, 20, 30, 40, 50, 60, 70]): PricingTier[] {
  return margins.map(margin => {
    const res = calculateSellingPriceFromMargin(cost, margin);
    return {
      marginPercent: margin,
      sellingPrice: res.sellingPrice,
      markupPercent: res.markupPercent,
      profit: res.grossProfit,
    };
  });
}

// Backward compatibility alias
export function calculateSellingPrice(cost: number, targetMarginPercent: number): number {
  return calculateSellingPriceFromMargin(cost, targetMarginPercent).sellingPrice;
}

function round(val: number): number {
  return Math.round(val * 100) / 100;
}

// ── Calculator template definition (src/lib/calc) ────────────────────────────

export const def: CalcDef = {
  fields: [
    {
      key: "mode",
      label: "I want to",
      type: "select",
      default: "known",
      options: [
        ["known", "Find margin and markup from cost and price"],
        ["margin", "Find the price for a target margin"],
        ["markup", "Find the price for a target markup"],
        ["cost", "Find the highest cost for a target margin"],
      ],
    },
    { key: "cost", label: "Cost", type: "number", default: 60, min: 0, help: "Used by every option except the last." },
    { key: "price", label: "Selling price", type: "number", default: 100, min: 0, help: "Used by the first and last options." },
    { key: "percent", label: "Target percentage", type: "number", default: 40, suffix: "%", min: 0, max: 1000, help: "Used by the last three options." },
  ],
  compute: (v) => {
    const cost = v.cost as number, price = v.price as number, p = v.percent as number;
    let r;
    switch (v.mode) {
      case "margin":
        if (p >= 100) return err("A margin of 100% or more isn't possible; use a number below 100.");
        r = calculateSellingPriceFromMargin(cost, p);
        break;
      case "markup":
        r = calculateSellingPriceFromMarkup(cost, p);
        break;
      case "cost":
        if (p >= 100) return err("A margin of 100% or more isn't possible; use a number below 100.");
        r = calculateCostFromPrice(price, p);
        break;
      default:
        if (price <= 0) return err("Enter a selling price above zero.");
        r = calculateMargin(cost, price);
    }
    const tiers = r.cost > 0 ? generatePricingTiers(r.cost) : [];
    return {
      primary: v.mode === "cost" ? { label: "Highest cost", value: money(r.cost, 2) } : v.mode === "known" ? { label: "Gross margin", value: pct(r.grossMarginPercent, 2), sub: `Markup ${pct(r.markupPercent, 2)}` } : { label: "Selling price", value: money(r.sellingPrice, 2), sub: `${money(r.grossProfit, 2)} profit` },
      rows: [
        { label: "Cost", value: money(r.cost, 2) },
        { label: "Selling price", value: money(r.sellingPrice, 2) },
        { label: "Gross profit", value: money(r.grossProfit, 2) },
        { label: "Gross margin", value: pct(r.grossMarginPercent, 2) },
        { label: "Markup", value: pct(r.markupPercent, 2) },
        { label: "Price ÷ cost", value: `${num(r.profitMultiplier, 2)}×` },
      ],
      table: tiers.length ? { head: ["Margin", "Price", "Markup", "Profit"], rows: tiers.map((t) => [`${t.marginPercent}%`, money(t.sellingPrice, 2), pct(t.markupPercent, 1), money(t.profit, 2)]), caption: `Prices at other margins for a cost of ${money(r.cost, 2)}` } : undefined,
      note: "Margin is profit as a share of the price. Markup is profit as a share of the cost, so it is always the bigger number.",
    };
  },
  formulas: ["\\text{Margin} = \\frac{\\text{price} - \\text{cost}}{\\text{price}}", "\\text{Markup} = \\frac{\\text{price} - \\text{cost}}{\\text{cost}}"],
  method: "Margin divides profit by the selling price; markup divides it by the cost. For a target margin, price = cost ÷ (1 − margin). For a target markup, price = cost × (1 + markup).",
  disclaimer: "finance",
};
