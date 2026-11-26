"use client";

import { createContext, useContext } from "react";
import type { CatalogEntry } from "@/runtime/ports";

export interface ToolLink {
  name: string;
  url: string;
}

export interface ToolContextValue {
  toolId: string;
  /** Tools that take files, for "Continue with…". */
  next: CatalogEntry[];
  /** Same-category tools for the right rail after a result. */
  siblings: ToolLink[];
  /** Ready-made Flows that start from this tool's input. */
  flows: ToolLink[];
  /** A template that shows its own result card calls this so the surface doesn't add a second one. */
  ownResults: () => void;
}

export const ToolContext = createContext<ToolContextValue | null>(null);

export function useToolContext(): ToolContextValue | null {
  return useContext(ToolContext);
}
