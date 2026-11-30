// Brand mark: "SI" monogram on a Windows-accent blue tile.
// Rendered to PNG by next/og (Satori), which supports only a subset of CSS: flexbox layout, inline styles.
// Shared by src/app/icon.tsx (browser tab) and src/app/apple-icon.tsx (iOS home screen).

export function MonogramIcon({ size, rounded = true }: { size: number; rounded?: boolean }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0078d4 0%, #60cdff 100%)",
        // iOS applies its own rounded mask to home-screen icons, so the apple icon stays square.
        borderRadius: rounded ? size * 0.22 : 0,
        color: "white",
        fontSize: size * 0.5,
        fontWeight: 700,
        letterSpacing: -size * 0.02,
        fontFamily: "sans-serif",
      }}
    >
      SI
    </div>
  )
}
