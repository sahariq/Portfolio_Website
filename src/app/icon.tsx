import { ImageResponse } from "next/og"
import { MonogramIcon } from "@/components/brand/monogram-icon"

// Browser tab favicon. Next.js serves this at /icon and adds <link rel="icon"> automatically.
export const size = { width: 32, height: 32 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(<MonogramIcon size={size.width} />, size)
}
