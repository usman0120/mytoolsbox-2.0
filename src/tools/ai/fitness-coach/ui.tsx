"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { NutritionAIEngine } from "./meals-ui";
import { FitnessAIEngine } from "./training-ui";

/** Fitness Coach: training plans and meal planning in one tool, with one safety preset. */
export function FitnessCoachEngine({ preset }: { preset?: string }) {
  return (
    <div className="space-y-3">
    <p className="text-[13px] text-muted-foreground">General guidance only, not medical advice. Check with a doctor or dietitian before big changes.</p>
    <ModeSwitch
      label="Coach mode"
      preset={preset}
      modes={[
        { id: "training", label: "Training", render: () => <FitnessAIEngine /> },
        { id: "meals", label: "Meals", render: () => <NutritionAIEngine /> },
      ]}
    />
    </div>
  );
}
