import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/* --- per-project constants: edit these three lines only ------------------ */
const TITLE = "Bite Map";
const SUBTITLE = "Discover restaurants, track everywhere you've eaten, and journal the meals worth remembering.";
const EYEBROW = "Food Exploration OS";
const BG = "#111110";
const FG = "#f5f4f1";
const MUTED = "#a3a09a";
const ACCENT = "#f0663f";
/* ------------------------------------------------------------------------ */

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: BG,
          color: FG,
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        {/* accent rule — the brand's structural device */}
        <div style={{ display: "flex", width: 96, height: 4, background: ACCENT }} />

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: ACCENT,
              fontWeight: 600,
            }}
          >
            {EYEBROW}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 92,
              lineHeight: 1.02,
              letterSpacing: -3,
              fontWeight: 700,
              maxWidth: 960,
            }}
          >
            {TITLE}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              lineHeight: 1.4,
              color: MUTED,
              maxWidth: 860,
            }}
          >
            {SUBTITLE}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: MUTED,
            borderTop: `1px solid ${MUTED}40`,
            paddingTop: 28,
          }}
        >
          <div style={{ display: "flex" }}>Gary Wang</div>
          <div style={{ display: "flex" }}>bite-map.vercel.app</div>
        </div>
      </div>
    ),
    size,
  );
}
