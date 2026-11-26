import "server-only";
import type { NextRequest } from "next/server";
import type { QuotaIdentity } from "@/server/quota";

export function clientIp(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

/** Every caller is a device (random ID from the browser) on a network (IP). There are no accounts. */
export async function resolveIdentity(request: NextRequest): Promise<QuotaIdentity> {
  const ip = clientIp(request);
  const device = request.headers.get("x-device-id")?.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64);
  // Without a device ID, fall back to the IP so the request still counts against a device-sized allowance.
  return { device: device ? `dev:${device}` : `ip:${ip}`, ip };
}
