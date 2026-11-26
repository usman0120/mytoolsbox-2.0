import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "work.timer",
  space: "work",
  category: "productivity",
  slug: "timer",
  name: "Timer",
  tagline: "Time laps with a stopwatch or count down to a date.",
  keywords: ["timer", "online timer", "stopwatch", "lap timer", "countdown timer", "days until", "event countdown", "deadline timer"],
  synonyms: ["stopwatch", "countdown", "lap timer", "days until"],
  jobs: ["time laps", "count down to a date", "days until an event", "export lap times"],
  template: "text",
  input: [],
  output: [],
  engine: "client",
  seo: {
    title: "Online Timer – Stopwatch and Countdown",
    description: "Free online timer with a lap stopwatch and a countdown to any date or deadline. Free, private, no sign-up. Runs in your browser and works offline.",
    h1: "Timer",
    variants: [
      {
        slug: "stopwatch",
        presetId: "stopwatch",
        title: "Online Stopwatch with Laps",
        h1: "Stopwatch",
        tagline: "Start, lap and export your times.",
        description: "Free online stopwatch with lap times, split stats and CSV export. Free, private, no sign-up. Runs in your browser and works offline.",
      },
      {
        slug: "countdown",
        presetId: "countdown",
        title: "Countdown Timer – Days Until Your Event",
        h1: "Countdown Timer",
        tagline: "Count down the days to an event or deadline.",
        description: "Count down the days, hours and minutes to an event, deadline or holiday. Free, private, no sign-up. Runs in your browser and works offline.",
      },
    ],
  },
  howTo: [
    "Pick Stopwatch or Countdown.",
    "Start the stopwatch, or set the date and time to count down to.",
    "Record laps or keep the countdown open; both keep running while you switch.",
  ],
  faq: [
    { q: "Does the stopwatch keep running if I switch to Countdown?", a: "Yes. Both modes stay open in the page, so a running stopwatch keeps counting while you set up a countdown." },
    { q: "Can I export lap times?", a: "Yes. The stopwatch exports laps with split times as a CSV file." },
    { q: "Does the countdown work when my browser is closed?", a: "It is calculated from your device clock, so it is correct again as soon as you reopen it." },
    { q: "Is my data uploaded?", a: "No. Timer runs in your browser and works offline." },
    { q: "Is it free?", a: "Yes. There is no sign-up and no limit." },
  ],
  related: ["study.pomodoro-timer", "work.task-board", "work.habit-tracker", "work.notepad"],
  legacySlugs: ["countdown-timer"],
  status: "live",
  offline: true,
};

export default manifest;
