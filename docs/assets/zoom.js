/* skeinlet image zoom.
 *
 * Screenshots and diagrams on the docs site open at full resolution on click.
 * The viewer itself is medium-zoom loaded from jsDelivr (pinned version with an
 * integrity hash), so the page ships no vendored copy. If the CDN is blocked or
 * the page is offline, images simply stay static: nothing throws.
 */
(function () {
  "use strict";
  if (window.__skeinletZoomLoaded) return;
  window.__skeinletZoomLoaded = true;

  var SRC = "https://cdn.jsdelivr.net/npm/medium-zoom@1.1.2/dist/medium-zoom.min.js";
  var SRI = "sha384-kRRREbu8lthVytGQVverh9PZPe8fRyg3vK2wO1w0kyeSqE7UfEdXhV/fWfaW/h3A";

  function isZoomable(img) {
    if (!img) return false;
    if (img.classList.contains("logo")) return false;      // nav mark
    if (img.closest(".share")) return false;               // share card preview
    if (img.hasAttribute("data-nozoom")) return false;
    var w = img.naturalWidth || img.width || 0;
    return w >= 320;                                        // skip icons and badges
  }

  function init() {
    if (typeof window.mediumZoom !== "function") return;
    var imgs = [].slice.call(document.querySelectorAll("main img, article img, .shot img"))
      .filter(isZoomable);
    if (!imgs.length) return;

    imgs.forEach(function (img) {
      img.setAttribute("data-zoomable", "");
      // Full-resolution source: same file, but declared so a future low-res
      // thumbnail can point at the original.
      if (!img.getAttribute("data-zoom-src")) img.setAttribute("data-zoom-src", img.currentSrc || img.src);
      if (!img.getAttribute("title")) img.setAttribute("title", "Click to enlarge");
    });

    var zoom = window.mediumZoom(imgs, {
      // No scrollOffset: medium-zoom applies it even at scrollY 0, which pushed
      // the image up under the sticky header instead of centring it.
      margin: 28,
      background: "rgba(4,6,10,.94)"
    });

    decorate(zoom);
  }

  /* The viewer fits the image to the window, so a narrow screen still shows a
     downscaled copy. A small bar gives 100%: open the original file in a tab,
     where the browser's own zoom and pan work. Esc closes the overlay. */
  var bar = null;

  function removeBar() {
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    bar = null;
  }

  function decorate(zoom) {
    zoom.on("open", function (ev) {
      removeBar();
      var img = ev.target;
      var src = img.getAttribute("data-zoom-src") || img.currentSrc || img.src;
      bar = document.createElement("div");
      bar.setAttribute("data-zoom-bar", "");
      bar.style.cssText = [
        "position:fixed", "top:16px", "right:16px", "z-index:1002",
        "display:flex", "align-items:center", "gap:8px",
        "font:12px/1 ui-monospace,SFMono-Regular,Menlo,monospace",
        "background:rgba(10,13,20,.92)", "border:1px solid rgba(255,255,255,.16)",
        "border-radius:9px", "padding:8px 10px", "color:#9aa3b7",
        "box-shadow:0 10px 30px rgba(0,0,0,.45)"
      ].join(";");

      var open = document.createElement("a");
      open.href = src;
      open.target = "_blank";
      open.rel = "noopener";
      open.textContent = "Open original \u2197";
      open.style.cssText = "color:#7dd3fc;text-decoration:none;font-weight:600";

      var hint = document.createElement("span");
      hint.textContent = "Esc";
      hint.style.cssText = "opacity:.75";

      bar.appendChild(open);
      bar.appendChild(hint);
      document.body.appendChild(bar);
    });
    zoom.on("close", removeBar);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && bar) zoom.close();
    });
  }

  function boot() {
    var s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.integrity = SRI;
    s.crossOrigin = "anonymous";
    s.referrerPolicy = "no-referrer";
    s.onload = function () {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
      else init();
    };
    s.onerror = function () { /* offline or blocked: images stay static */ };
    document.head.appendChild(s);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
