"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { KanbanBoardEngine } from "./board-ui";
import { TodoListEngine } from "./list-ui";
import { DailyPlannerEngine } from "./today-ui";

/** Task Board: List, Board and Today views. Each view keeps its own items in this browser. */
export function TaskBoardEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="Task Board view"
      preset={preset}
      modes={[
        { id: "list", label: "List", render: () => <TodoListEngine /> },
        { id: "board", label: "Board", render: () => <KanbanBoardEngine /> },
        { id: "today", label: "Today", render: () => <DailyPlannerEngine /> },
      ]}
    />
  );
}
