/*
Copyright (C) 2026 DiamondX HEN contributors

DiamondX Host: a light two-stage launcher.

  1. The page waits two seconds so the PS4 browser can settle its heap.
  2. If a BinLoader is already listening on 9090, the user can send
     payload.bin to it as a raw ArrayBuffer (no giant JS array in memory).
  3. Otherwise the exploit page runs as usual.

Nothing here loads images or third-party libraries; the whole host is this
file plus index.html.
*/

(function () {
  "use strict";

  var BINLOADER = "http://127.0.0.1:9090";
  var EXPLOIT = "afterglow/combined.html";
  var START_DELAY = 2000;

  var statusEl, fillEl, detailEl, sendEl, goEl;

  function setStatus(text, cls) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = cls || "";
  }

  function setDetail(text) {
    if (detailEl) detailEl.textContent = text;
  }

  function progress(percent) {
    if (fillEl) fillEl.style.width = percent + "%";
  }

  function probeBinLoader(callback) {
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      callback(false);
    }, 1500);

    function finish(up) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      callback(up);
    }

    try {
      fetch(BINLOADER + "/status", { cache: "no-store" })
        .then(function (res) { finish(res && res.ok); })
        .catch(function () { finish(false); });
    } catch (err) {
      finish(false);
    }
  }

  function startExploit() {
    progress(100);
    setStatus("جارٍ فتح صفحة الثغرة...", "warn");
    location.href = EXPLOIT;
  }

  function sendPayload() {
    sendEl.disabled = true;
    progress(20);
    setStatus("جارٍ تحميل ملف الحمولة...", "warn");
    setDetail("payload.bin");

    fetch("payload.bin", { cache: "force-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.arrayBuffer();
      })
      .then(function (buffer) {
        progress(60);
        setStatus("جارٍ الإرسال إلى BinLoader...", "warn");
        setDetail(buffer.byteLength + " بايت");

        return fetch(BINLOADER + "/", {
          method: "POST",
          body: buffer,
          headers: { "Content-Type": "application/octet-stream" },
        });
      })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        progress(100);
        setStatus("تم إرسال الحمولة بنجاح ✓", "ok");
        setDetail("هيتم إغلاق الصفحة بعد 3 ثوانٍ لتحرير الذاكرة.");

        setTimeout(function () {
          try { window.close(); } catch (err) {}
        }, 3000);
      })
      .catch(function (err) {
        sendEl.disabled = false;
        progress(0);
        setStatus("تعذّر الإرسال: " + (err && err.message ? err.message : err), "err");
        setDetail("تأكد إن BinLoader شغال على المنفذ 9090، أو ابدأ الثغرة العادية.");
        if (goEl) goEl.style.display = "inline-block";
      });
  }

  function boot() {
    statusEl = document.getElementById("status");
    fillEl = document.getElementById("fill");
    detailEl = document.getElementById("detail");
    sendEl = document.getElementById("send");
    goEl = document.getElementById("go");

    if (sendEl) sendEl.addEventListener("click", sendPayload);
    if (goEl) goEl.addEventListener("click", startExploit);

    progress(10);
    setStatus("الصفحة جاهزة، بانتظار استقرار الذاكرة...");

    // Two seconds of quiet before anything runs: the browser needs them to
    // free the heap left over from the previous page.
    setTimeout(function () {
      progress(40);
      setStatus("جارٍ فحص BinLoader...");

      probeBinLoader(function (up) {
        if (up) {
          progress(50);
          setStatus("BinLoader يعمل على المنفذ 9090", "ok");
          setDetail("يمكنك إرسال الحمولة مباشرة أو بدء الثغرة العادية.");
          if (sendEl) sendEl.style.display = "inline-block";
          if (goEl) goEl.style.display = "inline-block";
        } else {
          startExploit();
        }
      });
    }, START_DELAY);
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot);
  else
    boot();
})();
