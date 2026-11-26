// AI allowance and protection limits (docs/finalization.md section 4). No accounts: every device gets the same.
export const AI_LIMITS = {
  /** Daily AI units per device (random ID kept in the browser, sent as a header). */
  deviceDaily: 20,
  /** Daily AI units per IP, for shared networks such as schools and offices. */
  ipDaily: 60,
  /** Requests per minute per device and per IP (sliding one-minute window). */
  perMinuteDevice: 6,
  perMinuteIp: 18,
  /** Global daily cap across everyone; kept below the providers' free-tier limits. */
  globalDaily: 1200,
  /** Max prompt length in characters. */
  maxPromptChars: 60_000,
} as const;
