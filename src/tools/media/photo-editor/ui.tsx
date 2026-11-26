"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { ImageGrayscaleEngine } from "./bw-ui";
import { ImageEditorEngine } from "./editor-ui";
import { AutoEnhancePhotoEngine } from "./enhance-ui";
import { ImageBlurSharpenEngine } from "./sharpen-ui";

/** Photo Editor: the full editor plus one-job modes (black and white, blur/sharpen, auto-enhance). */
export function PhotoEditorEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="Photo Editor mode"
      preset={preset}
      modes={[
        { id: "editor", label: "Editor", render: () => <ImageEditorEngine /> },
        { id: "black-and-white", label: "Black & white", render: () => <ImageGrayscaleEngine /> },
        { id: "sharpen", label: "Blur & sharpen", render: () => <ImageBlurSharpenEngine /> },
        { id: "auto-enhance", label: "Auto-enhance", render: () => <AutoEnhancePhotoEngine /> },
      ]}
    />
  );
}
