// The "bridge": a small script injected into every page the fake Chrome displays.
//
// Pages are shown in a sandboxed <iframe srcdoc> with an opaque origin, so the React app
// can't reach into them and they can't reach out. postMessage is the only channel. The
// bridge reports what a real browser would know about its page (link clicks, hovered links,
// right-clicks, shortcuts) and carries out the few commands the browser UI sends back
// (find in page, zoom).
//
// It is the only script allowed to run in the frame: the page's CSP only permits the nonce
// this script is served with (see rewrite.ts).

/** Message type prefix, shared with src/apps/browser/web-view.tsx */
export const BRIDGE_SOURCE = "portfolio-chrome"

export const BRIDGE_SCRIPT = String.raw`
(function () {
  var SOURCE = "portfolio-chrome";
  function send(type, data) {
    var msg = data || {};
    msg.source = SOURCE;
    msg.type = type;
    try { window.parent.postMessage(msg, "*"); } catch (_) {}
  }
  function abs(url) {
    try { return new URL(url, document.baseURI).toString(); } catch (_) { return null; }
  }
  function withoutHash(url) {
    var i = url.indexOf("#");
    return i === -1 ? url : url.slice(0, i);
  }
  function linkOf(target) {
    return target && target.closest ? target.closest("a[href], area[href]") : null;
  }

  // ---- lazy images: with the page's own scripts off, nothing swaps data-src into src ----
  function fixLazyImages() {
    document.querySelectorAll("img[data-src], img[data-lazy-src], img[data-original]").forEach(function (img) {
      var real = img.getAttribute("data-src") || img.getAttribute("data-lazy-src") || img.getAttribute("data-original");
      var current = img.getAttribute("src") || "";
      if (real && (!current || current.indexOf("data:") === 0)) img.setAttribute("src", real);
    });
    document.querySelectorAll("img[data-srcset], source[data-srcset]").forEach(function (el) {
      if (!el.getAttribute("srcset")) el.setAttribute("srcset", el.getAttribute("data-srcset"));
    });
  }

  // ---- links ----
  function scrollToHash(hash) {
    var id = decodeURIComponent(hash.replace(/^#/, ""));
    if (!id) { window.scrollTo(0, 0); return; }
    var el = document.getElementById(id) || document.getElementsByName(id)[0];
    if (el) el.scrollIntoView();
  }

  function handleLink(e, forceNewTab) {
    var a = linkOf(e.target);
    if (!a) return;
    var raw = a.getAttribute("href") || "";
    if (/^\s*javascript:/i.test(raw)) { e.preventDefault(); return; }
    var url = abs(raw);
    if (!url) return;
    e.preventDefault();
    if (/^(mailto|tel|sms):/i.test(url)) { send("open-external", { url: url }); return; }
    if (!/^https?:/i.test(url)) return;

    var newTab = forceNewTab || e.ctrlKey || e.metaKey || a.target === "_blank";
    // A link to another part of this same page just scrolls, as in a real browser
    if (!newTab && withoutHash(url) === withoutHash(document.baseURI) && url.indexOf("#") !== -1) {
      scrollToHash(url.slice(url.indexOf("#")));
      send("hash", { url: url });
      return;
    }
    send("navigate", { url: url, newTab: newTab, background: forceNewTab || e.ctrlKey || e.metaKey });
  }

  document.addEventListener("click", function (e) { if (e.button === 0) handleLink(e, false); }, true);
  // Middle-click opens a background tab
  document.addEventListener("auxclick", function (e) { if (e.button === 1) handleLink(e, true); }, true);

  document.addEventListener("submit", function (e) {
    var form = e.target;
    e.preventDefault();
    var action = abs(form.getAttribute("action") || document.baseURI);
    if (!action) return;
    if ((form.method || "get").toLowerCase() !== "get") { send("form-blocked", { url: action }); return; }
    try {
      var u = new URL(action);
      u.search = "";
      new FormData(form).forEach(function (v, k) { if (typeof v === "string") u.searchParams.append(k, v); });
      send("navigate", { url: u.toString(), newTab: form.target === "_blank" });
    } catch (_) {}
  }, true);

  // ---- status bubble: the URL shown bottom-left while hovering a link ----
  var hovered = null;
  document.addEventListener("mouseover", function (e) {
    var a = linkOf(e.target);
    var url = a ? abs(a.getAttribute("href") || "") : null;
    if (url !== hovered) { hovered = url; send("hover", { url: url }); }
  }, true);
  document.addEventListener("mouseleave", function () {
    if (hovered) { hovered = null; send("hover", { url: null }); }
  });

  // ---- clicks inside a frame never reach the parent document, so say so explicitly ----
  document.addEventListener("pointerdown", function () { send("activate"); }, true);

  document.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    var a = linkOf(e.target);
    var img = e.target && e.target.closest ? e.target.closest("img") : null;
    send("context-menu", {
      x: e.clientX,
      y: e.clientY,
      linkUrl: a ? abs(a.getAttribute("href") || "") : null,
      imageUrl: img ? abs(img.currentSrc || img.getAttribute("src") || "") : null,
      selection: String(window.getSelection() || "").trim().slice(0, 200),
    });
  }, true);

  // ---- keyboard shortcuts: forward the ones the browser UI handles ----
  document.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    var wanted =
      (mod && ["l", "r", "f", "d", "h", "j", "u", "b", "=", "+", "-", "0"].indexOf(k) !== -1) ||
      (e.altKey && (k === "arrowleft" || k === "arrowright" || k === "home")) ||
      k === "f5" || k === "f6" || k === "f3" || (k === "escape");
    if (!wanted) return;
    if (k !== "escape") e.preventDefault();
    send("key", { key: e.key, ctrlKey: mod, altKey: e.altKey, shiftKey: e.shiftKey });
  }, true);

  // ---- find in page ----
  var marks = [];
  var active = -1;
  function clearFind() {
    marks.forEach(function (m) {
      var parent = m.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(m.textContent || ""), m);
      parent.normalize();
    });
    marks = [];
    active = -1;
  }
  function setActive(i) {
    if (!marks.length) { active = -1; return; }
    if (marks[active]) marks[active].removeAttribute("data-active");
    active = (i + marks.length) % marks.length;
    marks[active].setAttribute("data-active", "");
    marks[active].scrollIntoView({ block: "center", inline: "nearest" });
  }
  function find(query) {
    clearFind();
    var q = query.toLowerCase();
    if (!q || !document.body) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var p = node.parentElement;
        if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|TITLE)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
        return node.nodeValue && node.nodeValue.toLowerCase().indexOf(q) !== -1 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    var nodes = [];
    while (walker.nextNode() && nodes.length < 2000) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      var lower = text.toLowerCase();
      var frag = document.createDocumentFragment();
      var from = 0;
      var at;
      while ((at = lower.indexOf(q, from)) !== -1 && marks.length < 1000) {
        if (at > from) frag.appendChild(document.createTextNode(text.slice(from, at)));
        var mark = document.createElement("mark");
        mark.setAttribute("data-chrome-find", "");
        mark.textContent = text.slice(at, at + q.length);
        frag.appendChild(mark);
        marks.push(mark);
        from = at + q.length;
      }
      if (from < text.length) frag.appendChild(document.createTextNode(text.slice(from)));
      node.parentNode.replaceChild(frag, node);
    });
    // Skip matches inside hidden elements: they can't be scrolled to
    marks = marks.filter(function (m) { return m.getClientRects().length > 0; });
  }

  // ---- commands from the browser UI ----
  window.addEventListener("message", function (e) {
    if (e.source !== window.parent || !e.data || e.data.source !== SOURCE) return;
    var d = e.data;
    if (d.type === "find") {
      if (d.query !== undefined) { find(d.query); setActive(0); }
      else if (marks.length) setActive(active + (d.backwards ? -1 : 1));
      send("find-result", { count: marks.length, active: marks.length ? active + 1 : 0 });
    } else if (d.type === "find-clear") {
      clearFind();
    } else if (d.type === "zoom") {
      document.documentElement.style.zoom = String(d.factor);
    } else if (d.type === "scroll-to-hash") {
      scrollToHash(d.hash);
    }
  });

  function ready() {
    fixLazyImages();
    send("ready", { title: document.title });
    if (location.hash) scrollToHash(location.hash);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
`
