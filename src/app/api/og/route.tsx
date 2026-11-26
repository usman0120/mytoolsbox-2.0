import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

// Brand mark (public/brand/logo-mark.svg): ink tile, open box, lime lid.
const BOX = "M18 28v12.5a8.5 8.5 0 0 0 8.5 8.5h11a8.5 8.5 0 0 0 8.5-8.5V28";

/** Social preview image in the brand style. ?title=&description=&category= */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const title = searchParams.get("title")?.slice(0, 90) || "Get small jobs done.";
    const description = searchParams.get("description")?.slice(0, 160) || "Free tools for PDFs, images, video, code, maths and more. Files never leave your device.";
    const category = searchParams.get("category")?.slice(0, 30) || "";

    return new ImageResponse(
      (
        <div style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", backgroundColor: "#141416", color: "#FAFAF9", fontFamily: "sans-serif" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <svg width="64" height="64" viewBox="0 0 64 64">
              <rect width="64" height="64" rx="15" fill="#232327" />
              <path d={BOX} fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
              <rect x="17" y="14.5" width="30" height="7.5" rx="3.75" fill="#C6F432" transform="rotate(-9 32 18.25)" />
            </svg>
            <span style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "-0.5px" }}>MyToolsBox</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "1000px" }}>
            {category && <span style={{ display: "flex", fontSize: "20px", fontWeight: 600, color: "#C6F432", textTransform: "uppercase", letterSpacing: "2px" }}>{category}</span>}
            <span style={{ fontSize: title.length > 35 ? "60px" : "72px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-2px" }}>{title}</span>
            <span style={{ fontSize: "26px", lineHeight: 1.4, color: "#A8A29E" }}>{description}</span>
          </div>

          <div style={{ display: "flex", gap: "32px", fontSize: "20px", color: "#D6D3D1" }}>
            <span>Files stay on your device</span>
            <span style={{ color: "#57534E" }}>·</span>
            <span>No sign-up</span>
            <span style={{ color: "#57534E" }}>·</span>
            <span>No ads</span>
          </div>
        </div>
      ),
      { width: 1200, height: 630 },
    );
  } catch (e: unknown) {
    return new Response(e instanceof Error ? e.message : "Error generating image", { status: 500 });
  }
}
