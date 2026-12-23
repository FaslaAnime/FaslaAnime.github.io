/*
 * One small notice, top right, like the GoldHEN box the PS4 shows when a
 * payload starts. It uses element.style only: the page CSP forbids inline
 * <style> and inline style attributes are read from the CSS file only there.
 * No image, no shadow, no animation, so the PS4 browser stays light.
 */
(function () {
  "use strict";

  var box = null;
  var titleEl = null;
  var textEl = null;
  var timer = null;

  var COLOURS = {
    ok: "#c8a45c",
    fail: "#b4544a",
    wait: "#7e8a94"
  };

  function build() {
    if (box && box.parentNode) return;
    box = document.createElement("div");
    box.id = "masryNotify";
    box.dir = "rtl";
    box.setAttribute("role", "status");
    var s = box.style;
    s.position = "fixed";
    s.top = "16px";
    s.right = "16px";
    s.left = "auto";
    s.maxWidth = "320px";
    s.padding = "12px 16px";
    s.background = "#1b1815";
    s.borderWidth = "1px 1px 1px 4px";
    s.borderStyle = "solid";
    s.borderColor = "#2a2621";
    s.borderRadius = "3px";
    s.fontFamily = "Tahoma, Arial, sans-serif";
    s.fontSize = "15px";
    s.lineHeight = "1.45";
    s.color = "#ece7df";
    s.textAlign = "right";
    s.display = "none";
    s.zIndex = "9999";

    titleEl = document.createElement("div");
    titleEl.style.fontWeight = "700";
    titleEl.style.marginBottom = "2px";

    textEl = document.createElement("div");
    textEl.style.fontSize = "14px";
    textEl.style.color = "#a29a8e";

    box.appendChild(titleEl);
    box.appendChild(textEl);
    document.body.appendChild(box);
  }

  function hide() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (box) box.style.display = "none";
  }

  // masryToast("ok", "تم تفعيل GoldHEN", "أغلق المتصفح وأعد فتحه")
  function toast(kind, title, text, hold) {
    if (!document.body) return;
    build();
    var colour = COLOURS[kind] || COLOURS.wait;
    box.style.borderRightColor = colour;
    titleEl.style.color = colour;
    titleEl.textContent = String(title || "");
    textEl.textContent = String(text || "");
    textEl.style.display = text ? "block" : "none";
    box.style.display = "block";
    if (timer) clearTimeout(timer);
    var ms = hold || (kind === "ok" ? 12000 : kind === "fail" ? 18000 : 8000);
    timer = setTimeout(hide, ms);
  }

  window.masryToast = toast;
  window.masryToastHide = hide;
})();
