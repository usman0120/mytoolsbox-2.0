"use client";

import { useState, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface ToolMode {
  id: string;
  label: string;
  render: () => ReactNode;
}

/**
 * Modes of one merged tool (e.g. Timer: Stopwatch / Countdown). A variant page opens its mode through
 * `preset`; switching modes keeps the URL, so each mode's work stays in place while the tab is open.
 */
export function ModeSwitch({ modes, preset, label }: { modes: ToolMode[]; preset?: string; label: string }) {
  const [mode, setMode] = useState(() => (modes.some((m) => m.id === preset) ? preset! : modes[0].id));
  return (
    <Tabs value={mode} onValueChange={(v) => setMode(String(v))}>
      <TabsList aria-label={label} className="mb-4 max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {modes.map((m) => (
          <TabsTrigger key={m.id} value={m.id}>
            {m.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {modes.map((m) => (
        <TabsContent key={m.id} value={m.id} keepMounted>
          {m.render()}
        </TabsContent>
      ))}
    </Tabs>
  );
}
