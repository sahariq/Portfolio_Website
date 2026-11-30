import { ImageResponse } from "next/og"
import { profile } from "@/content/profile"

// Link preview image for LinkedIn, Slack, X, etc. Next.js wires this into
// og:image and twitter:image automatically.
export const alt = `${profile.name}: ${profile.headline}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const STACK = ["React", "Next.js", "TypeScript", "Node.js", "FastAPI", "Python", "LangChain / RAG"]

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
          padding: "72px 80px",
          background: "linear-gradient(135deg, #0b2a44 0%, #141414 60%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        {/* Window-style title bar, a nod to the desktop UI */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, background: "#60cdff" }} />
          <div style={{ fontSize: 26, color: "rgba(255,255,255,0.55)" }}>Portfolio OS</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05 }}>{profile.name}</div>
          <div style={{ fontSize: 44, color: "#60cdff", marginTop: 12 }}>{profile.headline}</div>
          <div style={{ fontSize: 28, color: "rgba(255,255,255,0.65)", marginTop: 20 }}>
            {`Production web apps and LLM/RAG systems · ${profile.location}`}
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {STACK.map((s) => (
            <div
              key={s}
              style={{
                fontSize: 24,
                padding: "8px 18px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.1)",
                color: "rgba(255,255,255,0.85)",
              }}
            >
              {s}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  )
}
