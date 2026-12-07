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

    window.mediumZoom(imgs, {
      margin: 28,
      background: "rgba(4,6,10,.94)",
      scrollOffset: 40,
      metaClick: true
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
