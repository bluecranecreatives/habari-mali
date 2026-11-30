import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BRAND = {
  name: "Habari Mali",
  tag: "BUSINESS · MARKETS · KENYA",
  bg: "#fbf5ec",
  fg: "#12294a",
  accent: "#dc2027",
  display: "BricolageGrotesque.ttf",
  mono: "IBMPlexMono.ttf",
  upper: false,
};

type FontSpec = { display: ArrayBuffer; mono: ArrayBuffer };

let cache: FontSpec | null = null;

async function fonts(): Promise<FontSpec> {
  if (cache) return cache;
  const dir = path.join(process.cwd(), "public/fonts");
  const [display, mono] = await Promise.all([
    readFile(path.join(dir, BRAND.display)),
    readFile(path.join(dir, BRAND.mono)),
  ]);
  cache = {
    display: display.buffer.slice(display.byteOffset, display.byteOffset + display.byteLength),
    mono: mono.buffer.slice(mono.byteOffset, mono.byteOffset + mono.byteLength),
  };
  return cache;
}

// Layout keeps everything inside the central band so square / 16:9 crops
// never cut the headline.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("t") || BRAND.name).slice(0, 118);
  const category = (searchParams.get("c") || "").slice(0, 40).toUpperCase();
  const f = await fonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: BRAND.bg,
          padding: "64px 0",
        }}
      >
        <div style={{ display: "flex", fontFamily: "Mono", fontSize: 24, letterSpacing: 6, color: BRAND.accent }}>
          {category || BRAND.name.toUpperCase()}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            width: 620,
            textAlign: "center",
            fontFamily: "Display",
            fontSize: title.length > 68 ? 44 : 52,
            lineHeight: 1.14,
            color: BRAND.fg,
          }}
        >
          {BRAND.upper ? title.toUpperCase() : title}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div style={{ width: 116, height: 8, backgroundColor: BRAND.accent }} />
          <div style={{ display: "flex", fontFamily: "Mono", fontSize: 18, letterSpacing: 3, color: BRAND.fg, opacity: 0.55 }}>
            {BRAND.tag}
          </div>
          <div style={{ display: "flex", fontFamily: "Mono", fontSize: 16, letterSpacing: 4, color: BRAND.fg, opacity: 0.4 }}>
            {BRAND.name.toUpperCase()}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Display", data: f.display, weight: 400 as const, style: "normal" as const },
        { name: "Mono", data: f.mono, weight: 400 as const, style: "normal" as const },
      ],
      headers: { "Cache-Control": "public, max-age=31536000, immutable" },
    },
  );
}