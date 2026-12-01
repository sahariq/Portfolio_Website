"use client"

import { useEffect, useState } from "react"
import { Clock, Download, FileCode2, Globe, Info, Star } from "lucide-react"
import { isInternal, isViewSource } from "../url"

const INTERNAL_ICONS: Record<string, typeof Globe> = {
  "duck://history/": Clock,
  "duck://bookmarks/": Star,
  "duck://downloads/": Download,
  "duck://version/": Info,
}

/** A site's icon, with Chrome's grey globe when there isn't one (or it fails to load). */
export function Favicon({ url, src, className = "size-4" }: { url: string; src?: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])

  if (isInternal(url)) {
    const Icon = INTERNAL_ICONS[url]
    if (Icon) return <Icon className={`${className} shrink-0 text-cr-text-2`} strokeWidth={1.75} />
    return <img src="/icons/apps/duckduckgo.png" alt="" className={`${className} shrink-0`} draggable={false} />
  }
  if (isViewSource(url)) return <FileCode2 className={`${className} shrink-0 text-cr-text-2`} strokeWidth={1.75} />
  if (!src || failed) return <Globe className={`${className} shrink-0 text-cr-text-2`} strokeWidth={1.75} />
  return (
    <img
      src={src}
      alt=""
      className={`${className} shrink-0 rounded-[2px] object-contain`}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}
