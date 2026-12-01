import { ImageResponse } from "next/og"
import { MonogramIcon } from "@/components/brand/monogram-icon"

// iOS "Add to Home Screen" icon. Next.js adds <link rel="apple-touch-icon"> automatically.
export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(<MonogramIcon size={size.width} rounded={false} />, size)
}
