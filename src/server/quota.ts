import "server-only";
import { AI_LIMITS } from "@/config/limits";
import { counterStore, sharedCounters } from "@/server/providers/ratelimit";

export interface QuotaIdentity {
  /** `dev:{deviceId}`, or `ip:{ip}` when the browser sent no device ID. */
  device: string;
  ip: string;
}

export interface QuotaState {
  used: number;
  limit: number;
  remaining: number;
}

const DAY = 60 * 60 * 24;
const today = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");
const dayKey = (id: string) => `ai:day:${today()}:${id}`;

/** Remaining allowance: the device's daily units, capped by what's left on the shared network. */
export async function getQuota(identity: QuotaIdentity): Promise<QuotaState> {
  const [byDevice, byIp] = await Promise.all([counterStore.get(dayKey(identity.device)), counterStore.get(dayKey(`ipday:${identity.ip}`))]);
  const remaining = Math.max(0, Math.min(AI_LIMITS.deviceDaily - byDevice, AI_LIMITS.ipDaily - byIp));
  return { used: byDevice, limit: AI_LIMITS.deviceDaily, remaining };
}

export type QuotaCheck =
  | { ok: true; quota: QuotaState }
  | { ok: false; status: 429 | 503; code: string; message: string; retryAfter?: number; quota?: QuotaState };

/** Checks the per-minute limits, the device and network daily allowances, and the global cap. */
export async function checkQuota(identity: QuotaIdentity, ip: string, cost = 1): Promise<QuotaCheck> {
  // On Vercel each serverless instance has its own memory, so in-memory limits would not hold.
  // Production refuses AI until a shared store (Upstash) is configured; all other tools are unaffected.
  if (!sharedCounters && process.env.VERCEL_ENV === "production") {
    return { ok: false, status: 503, code: "AI_UNAVAILABLE", message: "AI is temporarily unavailable. All other tools work as usual." };
  }
  const minute = Math.floor(Date.now() / 60_000);
  const [byDevice, byIp] = await Promise.all([
    counterStore.incr(`ai:min:${minute}:${identity.device}`, 70),
    counterStore.incr(`ai:min:${minute}:ip:${ip}`, 70),
  ]);
  if (byDevice > AI_LIMITS.perMinuteDevice || byIp > AI_LIMITS.perMinuteIp) {
    return { ok: false, status: 429, code: "RATE_LIMITED", message: "You're sending requests quickly. Wait a minute and try again.", retryAfter: 60 };
  }

  const quota = await getQuota(identity);
  if (quota.remaining < cost) {
    return {
      ok: false,
      status: 429,
      code: "DAILY_LIMIT",
      message: `You've used today's free AI allowance. It resets at midnight UTC; every other tool keeps working.`,
      quota,
    };
  }

  const global = await counterStore.get(`ai:global:${today()}`);
  if (global + cost > AI_LIMITS.globalDaily) {
    return { ok: false, status: 503, code: "AI_BUSY", message: "AI is busy right now. Try again later; all other tools keep working." };
  }
  return { ok: true, quota };
}

/** Records usage after a successful AI response (device, network and global counters). */
export async function consumeQuota(identity: QuotaIdentity, cost = 1): Promise<QuotaState> {
  await Promise.all([
    counterStore.incr(dayKey(identity.device), DAY + 3600, cost),
    counterStore.incr(dayKey(`ipday:${identity.ip}`), DAY + 3600, cost),
    counterStore.incr(`ai:global:${today()}`, DAY + 3600, cost),
  ]);
  return getQuota(identity);
}
