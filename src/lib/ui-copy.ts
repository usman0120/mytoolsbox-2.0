// Shared US English interface copy. No language switching or translation runtime.
const COPY: Record<string, string> = {
  // Categories
  cat_documents: "Documents",
  cat_images: "Images",
  cat_developer: "Developer",
  cat_calculators: "Calculators",
  cat_writing: "Writing",
  cat_media: "Media",
  cat_security: "Security",

  // Tool Engine
  engine_loading: "Loading tool workspace...",

  // Contact Page
  contact_title: "Contact Us",
  contact_subtitle: "Questions, tool requests or bug reports. We read every message.",

  // Offline & Processing Status
  status_ready: "Ready",
  status_uploading: "Uploading",
  status_processing: "Processing",
  status_done: "Done",
  status_error: "Error",
  status_cancelled: "Cancelled",
  status_unsupported: "Unsupported",
  status_limit_exceeded: "Limit Exceeded",
};

export function uiText(key: string, fallback?: string): string { return COPY[key] ?? fallback ?? key; }
export const UI_COPY = {
  t: uiText,
  toolName: (_slug: string, name: string) => name,
  categoryName: (id: string, name: string) => COPY[`cat_${id}`] ?? name,
};
