import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "work.task-board",
  space: "work",
  category: "productivity",
  slug: "task-board",
  name: "Task Board",
  tagline: "Plan tasks as a list, a board or today's schedule.",
  keywords: ["to-do list", "todo list", "task manager", "kanban board", "task board", "daily planner", "checklist", "day planner"],
  synonyms: ["to-do list", "kanban", "daily planner", "checklist"],
  jobs: ["keep a to-do list", "move cards across a kanban board", "plan today hour by hour"],
  template: "text",
  input: [],
  output: [{ type: "text", accept: ["text/plain"] }],
  engine: "client",
  seo: {
    title: "Task Board – To-do List, Kanban and Day Planner",
    description: "Plan tasks as a to-do list, a drag-and-drop kanban board or an hour-by-hour day plan, all saved in your browser. Free, private, no sign-up. Works offline.",
    h1: "Task Board",
    variants: [
      {
        slug: "to-do-list",
        presetId: "list",
        title: "To-do List – Simple Task Manager",
        h1: "To-do List",
        tagline: "Add, prioritize and check off tasks.",
        description: "A simple to-do list with priorities, due dates and filters, saved in your browser. Free, private, no sign-up. Works offline.",
      },
      {
        slug: "kanban",
        presetId: "board",
        title: "Kanban Board – Drag and Drop Tasks",
        h1: "Kanban Board",
        tagline: "Move cards from To do to Done.",
        description: "A drag-and-drop kanban board with columns, labels and priorities, saved in your browser. Free, private, no sign-up. Works offline.",
      },
      {
        slug: "daily-planner",
        presetId: "today",
        title: "Daily Planner – Plan Your Day by the Hour",
        h1: "Daily Planner",
        tagline: "Block out today hour by hour.",
        description: "Plan your day in time blocks with priorities and notes, saved in your browser for each date. Free, private, no sign-up. Works offline.",
      },
    ],
  },
  howTo: [
    "Pick a view: List, Board or Today.",
    "Add tasks, cards or time blocks.",
    "Everything saves in this browser as you go.",
  ],
  faq: [
    { q: "Where are my tasks saved?", a: "In this browser on this device. Nothing is uploaded, and there is no account." },
    { q: "Do the three views share tasks?", a: "Not yet. List, Board and Today each keep their own items, so you can use them for different kinds of planning." },
    { q: "Does it work offline?", a: "Yes. After the first visit, Task Board works without a connection." },
    { q: "Will my tasks survive closing the tab?", a: "Yes. They stay until you clear them or clear this site's data in your browser." },
    { q: "Is it free?", a: "Yes. There is no sign-up and no limit." },
  ],
  related: ["work.timer", "work.notepad", "work.habit-tracker", "study.pomodoro-timer"],
  legacySlugs: ["todo-list"],
  status: "live",
  offline: true,
};

export default manifest;
