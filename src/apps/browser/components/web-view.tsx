"use client"

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react"

// Must match BRIDGE_SOURCE in app/api/browser/fetch/bridge.ts
const SOURCE = "portfolio-chrome"

/** Messages the bridge script inside the page sends up */
export type BridgeMessage =
  | { type: "ready"; title: string }
  | { type: "navigate"; url: string; newTab?: boolean; background?: boolean }
  | { type: "hash"; url: string }
  | { type: "hover"; url: string | null }
  | { type: "open-external"; url: string }
  | { type: "form-blocked"; url: string }
  | { type: "activate" }
  | { type: "context-menu"; x: number; y: number; linkUrl: string | null; imageUrl: string | null; selection: string }
  | { type: "key"; key: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean }
  | { type: "find-result"; count: number; active: number }

export interface WebViewHandle {
  /** Send a command to the page: find, find-clear, zoom, scroll-to-hash */
  post: (message: Record<string, unknown>) => void
  /** Where the frame sits on screen, to place menus opened from inside it */
  rect: () => DOMRect | undefined
}

interface WebViewProps {
  html: string
  zoom: number
  onMessage: (message: BridgeMessage) => void
}

/**
 * Shows one web page.
 *
 * `sandbox="allow-scripts"` without `allow-same-origin` gives the frame a unique, throwaway
 * origin: the bridge script can run, but nothing in the frame can read this site's cookies
 * or storage, touch its DOM, or navigate the top window. postMessage is the only way in or out.
 */
export const WebView = forwardRef<WebViewHandle, WebViewProps>(function WebView({ html, zoom, onMessage }, ref) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  // Keep the newest callback without re-subscribing the listener on every render
  const onMessageRef = useRef(onMessage)
  const zoomRef = useRef(zoom)
  useEffect(() => {
    onMessageRef.current = onMessage
    zoomRef.current = zoom
  })

  const post = (message: Record<string, unknown>) =>
    frameRef.current?.contentWindow?.postMessage({ ...message, source: SOURCE }, "*")

  useImperativeHandle(ref, () => ({ post, rect: () => frameRef.current?.getBoundingClientRect() }))

  useEffect(() => {
    const onWindowMessage = (e: MessageEvent) => {
      // Only trust messages from *this* frame. Any page anywhere can call postMessage.
      if (e.source !== frameRef.current?.contentWindow || e.data?.source !== SOURCE) return
      const message = e.data as BridgeMessage
      if (message.type === "ready" && zoomRef.current !== 1) post({ type: "zoom", factor: zoomRef.current })
      if (message.type === "activate") {
        // A click inside a frame never reaches this document, so the desktop wouldn't know to
        // focus this window or close open menus. Replay it on the frame element.
        frameRef.current?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))
        frameRef.current?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }))
      }
      onMessageRef.current(message)
    }
    window.addEventListener("message", onWindowMessage)
    return () => window.removeEventListener("message", onWindowMessage)
  }, [])

  useEffect(() => {
    post({ type: "zoom", factor: zoom })
  }, [zoom])

  return (
    <iframe
      ref={frameRef}
      title="Web page"
      srcDoc={html}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      className="absolute inset-0 h-full w-full border-0 bg-white"
    />
  )
})
