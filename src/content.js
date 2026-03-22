(function () {
  "use strict";

  var MODE_ATTR = "data-xvv-movie-mode";
  var BTN_ATTR = "data-xvv-toggle";
  var lastUrl = location.href;
  var isActive = false;
  var refreshQueued = false;
  var ignoreNextMutation = false;

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function getFirstVideoPost() {
    var col = document.querySelector(
      '[data-testid="primaryColumn"], [data-xvv-primary-column]'
    );
    if (!col) return null;

    var articles = col.querySelectorAll(
      'article[data-testid="tweet"], article[data-xvv-post]'
    );

    for (var i = 0; i < articles.length; i++) {
      var a = articles[i];
      if (a.querySelector("video") && a.getBoundingClientRect().height > 0) {
        return a;
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Toggle
  // ---------------------------------------------------------------------------

  function activate() {
    isActive = true;
    ignoreNextMutation = true;
    document.documentElement.setAttribute(MODE_ATTR, "on");
    syncButton();
  }

  function deactivate() {
    isActive = false;
    ignoreNextMutation = true;
    document.documentElement.removeAttribute(MODE_ATTR);
    syncButton();
  }

  function toggle() {
    isActive ? deactivate() : activate();
  }

  // ---------------------------------------------------------------------------
  // Button — icon only, no text
  // ---------------------------------------------------------------------------

  function syncButton() {
    var btn = document.querySelector("[" + BTN_ATTR + "]");
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(isActive));
    btn.setAttribute("aria-label", isActive ? "Exit theater mode" : "Theater mode");
    btn.title = isActive ? "Exit theater mode" : "Theater mode";
  }

  function createButton() {
    var btn = document.createElement("button");
    btn.setAttribute(BTN_ATTR, "");
    btn.type = "button";
    btn.setAttribute("aria-label", isActive ? "Exit theater mode" : "Theater mode");
    btn.title = isActive ? "Exit theater mode" : "Theater mode";
    btn.setAttribute("aria-pressed", String(isActive));
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggle();
    });
    return btn;
  }

  function ensureButton() {
    var existing = document.querySelector("[" + BTN_ATTR + "]");
    if (existing) {
      syncButton();
      return;
    }

    var post = getFirstVideoPost();
    if (!post) return;

    // Find the video player container
    var player =
      post.querySelector('[data-testid="videoPlayer"]') ||
      post.querySelector("[data-xvv-video-shell]");
    if (!player) return;

    // Attach to card.wrapper (has overflow:hidden + border-radius on real X,
    // so the button stays within the rounded card). Falls back to
    // card.layoutLarge.media or player itself.
    var overlay =
      post.querySelector('[data-testid="card.wrapper"]') ||
      post.querySelector('[data-testid="card.layoutLarge.media"]') ||
      player;

    var pos = getComputedStyle(overlay).position;
    if (pos === "static") {
      overlay.style.position = "relative";
    }

    var btn = createButton();
    overlay.appendChild(btn);
  }

  // ---------------------------------------------------------------------------
  // Refresh loop
  // ---------------------------------------------------------------------------

  function refresh() {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      deactivate();
    }
    ensureButton();
  }

  function queueRefresh() {
    if (ignoreNextMutation) {
      ignoreNextMutation = false;
      return;
    }
    if (refreshQueued) return;
    refreshQueued = true;
    requestAnimationFrame(function () {
      refreshQueued = false;
      refresh();
    });
  }

  // ---------------------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------------------

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isActive) deactivate();
  });

  new MutationObserver(queueRefresh).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  setInterval(function () {
    if (location.href !== lastUrl) queueRefresh();
  }, 500);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh, { once: true });
  } else {
    refresh();
  }
})();
