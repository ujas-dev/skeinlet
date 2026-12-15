/* skeinlet share toolkit. Injects a share section with suggested post text,
   hashtags and per-network buttons. No dependencies; degrades gracefully. */
(function () {
  "use strict";
  if (window.__skeinletShareLoaded) return;
  window.__skeinletShareLoaded = true;

  // Project home and source. Both always travel with a share so a reposted
  // draft still points people at the project, not just the page it came from.
  var HOME = "https://ujas-dev.github.io/skeinlet/";
  var REPO = "https://github.com/ujas-dev/skeinlet";

  function meta(sel, attr) {
    var el = document.querySelector(sel);
    return el ? (el.getAttribute(attr || "content") || "").trim() : "";
  }

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(function () {
    // Page without a canonical (the 404 page) shares the project home instead of
    // sharing a URL that does not exist.
    var canonical = (document.querySelector('link[rel="canonical"]') || {}).href || HOME;
    var url = canonical.replace(/#.*$/, "");
    var title = meta('meta[property="og:title"]') || document.title;
    var desc = meta('meta[property="og:description"]') || meta('meta[name="description"]') || "";
    var image = meta('meta[property="og:image"]') || "";

    var tags = ["MCP", "AIAgents", "LLM", "DeveloperTools", "OpenSource", "ContextEngineering", "ClaudeCode", "Cursor"];
    var tagLine = tags.map(function (t) { return "#" + t; }).join(" ");

    var post = "Most agent tooling makes you choose: a folder of prompt snippets, a thin MCP server, or manual context juggling.\n\n"
      + "skeinlet is a local, zero-dependency MCP harness that adds the missing layer:\n"
      + "\u2192 routes each request to a mode + workflow\n"
      + "\u2192 compresses the pack index to a token budget (~96.6% smaller)\n"
      + "\u2192 loads only the bodies a step needs\n"
      + "\u2192 returns allow / confirm / deny from guardrails\n"
      + "\u2192 traces every call so the harness improves itself\n\n"
      + "25 tools \u00b7 133 original packs \u00b7 MIT \u00b7 runs on 127.0.0.1\n"
      + "Benchmarked, not just described: 96.2% routing accuracy on a labeled set.\n\n"
      + "Home: " + HOME + "\n"
      + "Code: " + REPO + "\n"
      + tagLine;

    var tweet = "skeinlet: a local, zero-dependency MCP harness for coding agents.\n\n"
      + "\u2192 routes requests to a workflow\n"
      + "\u2192 compresses context (~96.6% smaller)\n"
      + "\u2192 guardrails with allow/confirm/deny\n"
      + "\u2192 25 tools, 133 packs, MIT\n\n"
      + HOME + "\n\n#MCP #AIAgents #LLM";
    if (tweet.length > 278) tweet = tweet.slice(0, 275) + "\u2026";

    var enc = encodeURIComponent;
    var links = {
      linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + enc(url),
      x: "https://twitter.com/intent/tweet?text=" + enc(tweet),
      reddit: "https://www.reddit.com/submit?url=" + enc(url) + "&title=" + enc(title),
      hn: "https://news.ycombinator.com/submitlink?u=" + enc(url) + "&t=" + enc(title),
      facebook: "https://www.facebook.com/sharer/sharer.php?u=" + enc(url),
      whatsapp: "https://api.whatsapp.com/send?text=" + enc(title + " " + url),
      telegram: "https://t.me/share/url?url=" + enc(url) + "&text=" + enc(title),
      email: "mailto:?subject=" + enc(title) + "&body=" + enc(post)
    };

    var sec = document.createElement("section");
    sec.className = "share";
    sec.id = "share";
    sec.innerHTML = ''
      + '<h2>Share skeinlet</h2>'
      + '<p class="sub">A ready-to-post draft with keywords and hashtags. Copy it, or use a network button. The image below is the link preview.</p>'
      + '<textarea id="skeinletShareText" readonly aria-label="Suggested post text"></textarea>'
      + '<div class="row">'
      + '<button class="sbtn primary" data-copy="post">Copy post</button>'
      + '<button class="sbtn" data-copy="link">Copy link</button>'
      + '<button class="sbtn" data-copy="tweet">Copy tweet</button>'
      + '<a class="sbtn" href="' + HOME + '" target="_blank" rel="noopener">Project home</a>'
      + '<a class="sbtn" data-net="linkedin" target="_blank" rel="noopener" aria-label="Share skeinlet on LinkedIn">LinkedIn</a>'
      + '<a class="sbtn" data-net="x" target="_blank" rel="noopener" aria-label="Share skeinlet on X">X / Twitter</a>'
      + '<a class="sbtn" data-net="reddit" target="_blank" rel="noopener" aria-label="Share skeinlet on Reddit">Reddit</a>'
      + '<a class="sbtn" data-net="hn" target="_blank" rel="noopener" aria-label="Share skeinlet on Hacker News">Hacker News</a>'
      + '<a class="sbtn" data-net="whatsapp" target="_blank" rel="noopener" aria-label="Share skeinlet on WhatsApp">WhatsApp</a>'
      + '<a class="sbtn" data-net="telegram" target="_blank" rel="noopener" aria-label="Share skeinlet on Telegram">Telegram</a>'
      + '<a class="sbtn" data-net="email" aria-label="Share skeinlet by email">Email</a>'
      + (image ? '<button class="sbtn" type="button" data-dl>Download image</button>' : '')
      + '<span class="toast" id="skeinletShareToast" role="status" aria-live="polite"></span>'
      + '</div>'
      + '<p class="tags">Keywords: <b>MCP server, Model Context Protocol, AI agents, LLM harness, context compression, token reduction, guardrails, Claude Code, Cursor, Codex</b><br>Hashtags: <b>' + tagLine.replace(/</g, "") + '</b></p>';

    var footer = document.querySelector("footer");
    if (footer && footer.parentNode) footer.parentNode.insertBefore(sec, footer);
    else document.body.appendChild(sec);

    var ta = sec.querySelector("#skeinletShareText");
    if (ta) ta.value = post;
    else console.warn("skeinlet share: textarea missing, showing the post inline");
    var toast = sec.querySelector("#skeinletShareToast");

    function say(msg) {
      toast.textContent = msg;
      clearTimeout(say._t);
      say._t = setTimeout(function () { toast.textContent = ""; }, 2600);
    }

    function copy(text, label) {
      function fallback() {
        try {
          ta.focus(); ta.select();
          var ok = document.execCommand("copy");
          say(ok ? label + " copied" : "Select the text and copy manually");
        } catch (e) { say("Select the text and copy manually"); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { say(label + " copied"); }, fallback);
      } else fallback();
    }

    // A cross-origin href with the download attribute is ignored by browsers, so
    // fetch the bytes and save them through a blob URL. If the fetch is blocked,
    // open the image instead of failing silently.
    function downloadImage(href) {
      if (!href) { say("No preview image on this page"); return; }
      var name = (href.split("?")[0].split("/").pop() || "skeinlet-og.png");
      if (!/\.(png|jpe?g|webp|svg)$/i.test(name)) name += ".png";
      say("Preparing image\u2026");
      fetch(href, { mode: "cors", credentials: "omit" })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.blob();
        })
        .then(function (blob) {
          var objUrl = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = objUrl;
          a.download = name;
          a.rel = "noopener";
          a.style.display = "none";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(objUrl); }, 5000);
          say("Image downloaded");
        })
        .catch(function () {
          window.open(href, "_blank", "noopener");
          say("Opened the image in a new tab");
        });
    }

    sec.querySelectorAll("[data-net]").forEach(function (a) {
      a.setAttribute("href", links[a.getAttribute("data-net")] || "#");
    });

    sec.addEventListener("click", function (e) {
      var dl = e.target.closest("[data-dl]");
      if (dl) { downloadImage(image); return; }
      var b = e.target.closest("[data-copy]");
      if (!b) return;
      var what = b.getAttribute("data-copy");
      if (what === "post") copy(post, "Post");
      else if (what === "link") copy(url, "Link");
      else if (what === "tweet") copy(tweet, "Tweet");
    });
  });
})();
