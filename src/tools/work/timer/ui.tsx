"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { CountdownTimerEngine } from "./countdown-ui";
import { StopwatchEngine } from "./stopwatch-ui";

/** Timer: Stopwatch and Countdown in one tool. Both stay mounted, so a running stopwatch keeps going. */
export function TimerEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="Timer mode"
      preset={preset}
      modes={[
        { id: "stopwatch", label: "Stopwatch", render: () => <StopwatchEngine /> },
        { id: "countdown", label: "Countdown", render: () => <CountdownTimerEngine /> },
      ]}
    />
  );
}
