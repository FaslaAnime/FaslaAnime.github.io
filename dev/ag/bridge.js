/* Our own glue around the vendored AGPL chain. No exploit code lives here. */
(function () {
  "use strict";

  /* Older PS4 WebKit has no URLSearchParams. */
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

  var payload = params.get("payload") || sessionStorage.getItem("masry_payload") || "goldhen";
  var fw = params.get("fw") || sessionStorage.getItem("masry_fw") || "";
  sessionStorage.setItem("masry_payload", payload);
  sessionStorage.setItem("masry_fw", fw);

  var bin = payload === "hen" ? "./hen.bin" : "./goldhen.bin";
  sessionStorage.setItem("payload_path", bin);

  var fwEl = document.getElementById("agFw");
  var payloadEl = document.getElementById("agPayload");
  if (fwEl) fwEl.textContent = fw || "من الجهاز";
  if (payloadEl) payloadEl.textContent = payload === "hen" ? "PS4HEN" : "GoldHEN 2.4b18.14";

  /* The landing page hands off inside this folder. The chain's own referrer
     guard requires that step before it will arm. */
  if (!isRun) {
    var msg = document.getElementById("agMsg");
    if (msg) msg.textContent = "جارٍ تشغيل السلسلة…";
    var keep = ["fw", "payload", "mem", "hx1400", "attempts", "verbose", "probe", "stop", "mode"];
    var pieces = [];
    keep.forEach(function (k) {
      var v = params.get(k);
      if (v !== null) pieces.push(encodeURIComponent(k) + "=" + encodeURIComponent(v));
    });
    var suffix = pieces.length ? "?" + pieces.join("&") : "";
    setTimeout(function () { location.replace("./run.html" + suffix); }, 700);
    return;
  }

  /* The chain asks the host whether the chosen payload is an ELF file. */
  window.isPayloadElf = function (path) {
    return /\.elf(?:\?|$)/i.test(String(path || ""));
  };

  /* The chain calls this when HEN is up. */
  window.jailbreakSuccess = function () {
    var state = document.getElementById("state");
    if (state) state.textContent = "تم تفعيل HEN. أغلق المتصفح وأعد فتحه";
    document.body.classList.add("done");
    if (typeof window.masryToast === "function") {
      window.masryToast("ok", "تم تفعيل GoldHEN", "أغلق المتصفح وأعد فتحه");
    }
  };

  /* The chain calls this when the kernel stage ran but the enabler did not. */
  window.jailbreakFail = function (text) {
    var state = document.getElementById("state");
    if (state) state.textContent = text || "فشل التهكير، أعد تشغيل الجهاز";
    document.body.classList.add("fail");
    if (typeof window.masryToast === "function") {
      window.masryToast("fail", "فشل التفعيل", "أعد تشغيل السوني وكرّر المحاولة");
    }
  };
})();
