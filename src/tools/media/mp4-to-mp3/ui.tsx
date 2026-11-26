"use client";

import { MediaJob, type MediaJobConfig } from "@/components/media/media-job";

const MP3: MediaJobConfig = {
  input: "any",
  title: "Add an MP4 to convert to MP3",
  hint: "Works with MP4, MOV, WebM and MKV videos, and with M4A audio.",
  formats: ["mp3"],
  action: "Convert to MP3",
  suffix: "audio",
  trim: true,
  audioBitrate: true,
};

const EXTRACT: MediaJobConfig = {
  ...MP3,
  title: "Add a video to extract its audio",
  hint: "Save the soundtrack of an MP4, MOV, WebM or MKV video as MP3, M4A, WAV or Ogg.",
  formats: ["mp3", "m4a", "wav", "ogg"],
  action: "Extract audio",
};

/** MP4 to MP3; the "extract-audio" variant offers every audio format. */
export function MP4MP3ConverterEngine({ preset }: { preset?: string }) {
  return <MediaJob config={preset === "extract-audio" ? EXTRACT : MP3} />;
}
