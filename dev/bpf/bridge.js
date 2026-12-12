/* Our own glue around the vendored AGPL chain. No exploit code lives here.
   This supplies the small host API the 4.50-5.07 chain expects from WebKitty. */
(function () {
  "use strict";

  /* Old PS4 WebKit (4.50 - 5.07) has no URLSearchParams. */
  function queryParam(name) {
    var raw = (location.search || "").replace(/^\?/, "");
    if (!raw) return null;
    var parts = raw.split("&");
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split("=");
      var key;
      try { key = decodeURIComponent(kv[0]); } catch (e0) { key = kv[0]; }
      if (key === name) {
        if (kv.length < 2) return "";
        var value = kv[1].replace(/\+/g, " ");
        try { return decodeURIComponent(value); } catch (e1) { return value; }
      }
    }
    return null;
  }
  var params = { get: queryParam };
  var isRun = /run\.html(?:\?|$)/.test(location.pathname);

  var payload = params.get("payload") || sessionStorage.getItem("masry_bpf_payload") || "goldhen";
  var fw = params.get("fw") || sessionStorage.getItem("masry_bpf_fw") || "";
  sessionStorage.setItem("masry_bpf_payload", payload);
  sessionStorage.setItem("masry_bpf_fw", fw);

  var bin = payload === "hen" ? "./hen.bin" : "./goldhen.bin";
  sessionStorage.setItem("payload_path", bin);
  // A BinLoader flag left over from an earlier run would skip the payload.
  try { sessionStorage.removeItem("binloader"); } catch (eBin) {}

  // The chain asks the host whether the chosen payload is an ELF file before
  // it decides how to load it. This host only ships raw .bin enablers, so the
  // answer is always no -- and answering at all is what keeps the vendored
  // chain from throwing a ReferenceError.
  window.isPayloadElf = function (path) {
    return /\.elf(?:\?|$)/i.test(String(path || ""));
  };

  var fwEl = document.getElementById("agFw");
  var payloadEl = document.getElementById("agPayload");
  if (fwEl) fwEl.textContent = fw || "من الجهاز";
  if (payloadEl) payloadEl.textContent = payload === "hen" ? "PS4HEN" : "GoldHEN 2.4b18.14";

  if (!isRun) {
    var msg = document.getElementById("agMsg");
    if (msg) msg.textContent = "جارٍ تشغيل السلسلة…";
    // Keep the hand-off explicit: a reload of run.html must not fall back to
    // the default payload just because session storage was cleared.
    var target = "./run.html?fw=" + encodeURIComponent(fw) +
      "&payload=" + encodeURIComponent(payload);
    setTimeout(function () { location.replace(target); }, 700);
    return;
  }

  var outEl = document.getElementById("console");
  var stateEl = document.getElementById("state");

  function log(text, colour) {
    if (outEl) {
      outEl.textContent += String(text) + "\n";
      outEl.scrollTop = outEl.scrollHeight;
    }
    if (stateEl && colour !== "dim") stateEl.textContent = String(text).slice(0, 140);
  }
  window.log = log;

  window.jailbreakSuccess = function () {
    if (stateEl) stateEl.textContent = "تم تفعيل HEN. أغلق المتصفح وأعد فتحه";
    document.body.classList.add("done");
    if (typeof window.masryToast === "function") {
      window.masryToast("ok", "تم تفعيل GoldHEN", "أغلق المتصفح وأعد فتحه");
    }
  };

  // Upstream reads the firmware straight from the PS4 user agent and compares
  // it as a number (and tests a few exact values with ===), so return a Number
  // rather than the matched string.
  window.getPs4FwVersion = function () {
    var m = /PlayStation\s+4[\/ ](\d+\.\d+)/.exec(navigator.userAgent || "");
    if (!m) return 0;
    var n = parseFloat(m[1]);
    return isNaN(n) ? 0 : n;
  };

  window.storage = {
    session: {
      set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
      get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
    }
  };

  function getScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error("failed to load " + src)); };
      document.body.appendChild(s);
    });
  }
  window.getScript = getScript;

  // Only main.js is loaded here. main.js loads the rest of the chain through
  // loadBpfDoubleFree() and then starts it once, so nothing runs twice.
  getScript("./main.js").then(function () {
    log("ملف السلسلة جاهز. بدء السلسلة…", "dim");
    if (typeof window.loadBpfDoubleFree === "function") {
      return window.loadBpfDoubleFree();
    }
    throw new Error("main.js did not define loadBpfDoubleFree");
  }).catch(function (e) {
    log("تعذر تحميل السلسلة: " + (e && e.message), "red");
  });
})();
