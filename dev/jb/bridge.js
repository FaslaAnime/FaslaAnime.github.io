/*
 * Masry bridge for the locally vendored PS4JB chains.
 * Written from scratch for this site. It only sets up storage, labels and the
 * hand-off to the unchanged chain files in the sibling folders.
 * No exploit, kernel or payload code lives here.
 */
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
  var path = (location.pathname || "").replace(/\/+$/, "");
  var chain = "badhoist";
  if (/\/relapse\//.test(path)) chain = "relapse";
  else if (/\/cssfontface\//.test(path)) chain = "cssfontface";
  else if (/\/slopkit\//.test(path)) chain = "slopkit";
  else if (/\/psfree\//.test(path)) chain = "psfree";

  var fw = params.get("fw") || sessionStorage.getItem("masry_fw") || "";
  var payload = params.get("payload") || "goldhen";
  sessionStorage.setItem("masry_fw", fw);
  sessionStorage.setItem("masry_payload", payload);
  window.__ps4jbFw = fw || null;

  /* Firmware as a number: 9.60 -> 960, 13.52 -> 1352. The query string wins
     because the host already resolved it; the user agent is the fallback for a
     bookmark or a direct visit. Some consoles report the minor in hex, so both
     readings are tried and the plausible one is kept. */
  function plausible(n) {
    if (!n) return false;
    if (n >= 450 && n <= 507) return true;
    if (n >= 600 && n <= 672) return true;
    if (n >= 700 && n <= 852) return true;
    if ([900, 903, 904, 950, 951, 960].indexOf(n) !== -1) return true;
    if (n >= 1000 && n <= 1102) return true;
    if (n >= 1150 && n <= 1202) return true;
    if (n >= 1250 && n <= 1300) return true;
    if ([1302, 1304, 1350, 1352].indexOf(n) !== -1) return true;
    return n === 1400 || n === 1402;
  }
  function fwNumber() {
    var fromParam = /^(\d+)\.([0-9a-fA-F]+)$/.exec(String(fw || "").trim());
    if (fromParam) {
      var n = parseInt(fromParam[1], 10) * 100 + parseInt(fromParam[2], 10);
      if (plausible(n)) return n;
    }
    var m = /PlayStation\s+4[\/ ](\d+)\.([0-9a-fA-F]+)/.exec(navigator.userAgent || "");
    if (!m) return 0;
    var dec = parseInt(m[1], 10) * 100 + parseInt(m[2], 10);
    if (plausible(dec)) return dec;
    var hex = parseInt(m[1], 10) * 100 + parseInt(m[2], 16);
    return plausible(hex) ? hex : dec;
  }
  var fwNum = fwNumber();

  // cssfontface and slopkit ship their own payload.bin beside the chain.
  // relapse picks hen.bin / goldhen.bin from its own firmware table: 13.52 is
  // the only routed firmware that gets GoldHEN, so the pick is mirrored here
  // instead of trusting the ?payload= hint.
  // Every chain in this host injects the official GoldHEN 2.4b18.14 build
  // (5.05 - 14.02). The v=2 query clears an older cached copy of the file.
  var payloadPath = "./payload.bin?v=2";
  if (chain === "relapse") payloadPath = "./goldhen.bin?v=2";
  if (chain === "badhoist") payloadPath = "./goldhen.bin?v=2";
  sessionStorage.setItem("payload_path", payloadPath);
  // A BinLoader flag from an earlier run would skip the payload entirely.
  try { sessionStorage.removeItem("binloader"); } catch (eBin) {}

  // WebKitty's own chain selector. Explicit values stop a stale choice from a
  // previous visit selecting the wrong kernel exploit.
  if (chain === "cssfontface") localStorage.setItem("exploitChain", "4");
  if (chain === "slopkit") {
    localStorage.setItem("exploitChain", fwNum >= 1250 && fwNum <= 1300 ? "6" : "5");
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }
  // Element.append() is a modern WebKit API; older consoles only have
  // appendChild, so add a text node explicitly.
  function addText(el, text) {
    if (!el) return;
    if (typeof el.append === "function") {
      el.append(text);
    } else {
      el.appendChild(document.createTextNode(text));
    }
  }
  function appendText(id, text) {
    addText(document.getElementById(id), text);
  }
  // Every chain finishes by calling setState with a known Arabic sentence.
  // The notice is fired from here once, so all chains report the same way.
  var lastNotice = "";
  // Set only when the chain itself says the payload is in. The promise of a
  // chain can resolve after an early "return", so it proves nothing alone.
  var chainDone = false;
  function notify(kind, title, text) {
    if (typeof window.masryToast !== "function") return;
    if (kind + title === lastNotice) return;
    lastNotice = kind + title;
    window.masryToast(kind, title, text);
  }
  function setState(text) {
    setText("state", text);
    var value = String(text || "");
    if (value.indexOf("فشل") === 0) {
      notify("fail", "فشل التفعيل", "أعد تشغيل السوني وكرّر المحاولة");
    } else if (value.indexOf("تم التفعيل") === 0 || value.indexOf("تم تفعيل") === 0) {
      notify("ok", "تم تفعيل GoldHEN", "أغلق المتصفح وأعد فتحه");
    }
  }

  var label = "Slopkit Relapse";
  if (chain === "cssfontface") label = "CSSFontFace + Lapse";
  if (chain === "slopkit") {
    label = localStorage.getItem("exploitChain") === "6" ? "Slopkit Netctrl" : "Slopkit Lapse";
  }
  if (chain === "badhoist") label = "BadHoist + Sleirsgoevy 6.7x";
  if (chain === "psfree") label = "PSFree + Lapse";

  setText("jbFw", fw || "من الجهاز");
  setText("jbChain", label);
  setText("jbPayload", "GoldHEN 2.4b18.14");

  // Hooks the vendored chains look for before they report a result.
  window.isPayloadElf = function (p) {
    return /\.elf(?:\?|$)/i.test(String(p || ""));
  };
  window.log = function (message) {
    var sink = document.getElementById("log") || document.getElementById("console");
    if (!sink) return;
    // Keep the first chain line on its own line, away from the placeholder text.
    var body = sink.textContent || "";
    var lead = body && body.slice(-1) !== "\n" ? "\n" : "";
    addText(sink, lead + String(message) + "\n");
  };
  window.jailbreakSuccess = function () {
    chainDone = true;
    setState("تم تفعيل HEN. أغلق المتصفح وأعد فتحه");
    document.body.classList.add("done");
  };
  window.jailbreakFail = function (text) {
    chainDone = true;
    setState(text ? "فشل التهكير: " + text : "فشل التهكير، أعد تشغيل الجهاز");
    document.body.classList.add("fail");
  };
  window.__ps4jbProgressComplete = function (ok) {
    chainDone = true;
    if (ok === false) {
      setState("فشل التهكير، أعد تشغيل الجهاز");
      document.body.classList.add("fail");
      return;
    }
    setState("تم التفعيل. أغلق المتصفح وأعد فتحه");
    document.body.classList.add("done");
  };
  window.__ps4jbProgressFail = function () {
    setState("فشل التهكير، أعد تشغيل الجهاز");
    document.body.classList.add("fail");
  };

  // A chain that stops on an early return never reports anything. This only
  // speaks up when five minutes pass with no result at all, so a slow run is
  // never cut short.
  var watchdog = null;
  function armWatchdog() {
    if (watchdog) clearTimeout(watchdog);
    watchdog = setTimeout(function () {
      if (chainDone) return;
      appendText("console", "لا نتيجة بعد 5 دقايق. أعد تشغيل المتصفح وجرب تاني.\n");
      window.jailbreakFail("انتهى الوقت بدون نتيجة");
    }, 300000);
  }

  if (chain === "cssfontface") {
    // main.js is a classic script loaded before this one; it only defines the
    // entry point, so the call belongs here after our storage is in place.
    if (typeof doCssFontFaceJailbreak === "function") {
      setState("جارٍ تشغيل السلسلة… لو ظهرت رسالة عدم الاستجابة اختار متابعة وانتظر");
      armWatchdog();
      Promise.resolve(doCssFontFaceJailbreak()).then(function () {
        // main.js resolves only after load_bin() created the payload thread,
        // which also calls jailbreakSuccess. If the hook did not fire, the run
        // stopped early and must not be dressed up as done.
        if (chainDone) return;
        appendText("console", "السلسلة وقفت قبل حقن البايلود. شوف آخر سطر في السجل.\n");
        setState("فشل التهكير، أعد تشغيل الجهاز");
        document.body.classList.add("fail");
      }).catch(function (error) {
        setState("فشل التهكير، أعد تشغيل الجهاز");
        appendText("console", (error && error.message ? error.message : String(error)) + "\n");
        document.body.classList.add("fail");
      });
    } else {
      setState("ملف السلسلة مش متحمل");
      document.body.classList.add("fail");
    }
    return;
  }

  if (chain === "psfree") {
    // bundle.js is loaded before this script and only defines the entry point.
    // doJailBreak() returns early at every failed stage, and a plain return
    // reads as success. Only jailbreakSuccess() may mark the run as done.
    if (typeof doJailBreak === "function") {
      setState("جارٍ تشغيل السلسلة… لو ظهرت رسالة عدم الاستجابة اختار متابعة وانتظر");
      armWatchdog();
      Promise.resolve(doJailBreak()).then(function () {
        if (chainDone) return;
        appendText("log", "السلسلة وقفت قبل حقن GoldHEN. شوف آخر سطر في السجل.\n");
        setState("فشل التهكير، أعد تشغيل الجهاز");
        document.body.classList.add("fail");
      }).catch(function (error) {
        setState("فشل التهكير، أعد تشغيل الجهاز");
        appendText("console", (error && error.message ? error.message : String(error)) + "\n");
        document.body.classList.add("fail");
      });
    } else {
      setState("ملف السلسلة مش متحمل");
      document.body.classList.add("fail");
    }
    return;
  }

  if (chain === "badhoist") {
    // 672entrypoint.js is loaded synchronously before this script and sets the
    // two flags below. The kernel file is the unchanged WebKitty 6.7x chain.
    var entry = window.entrypoint672_result || 0;
    var setup = window.exploitsetup672_result || 0;
    appendText("log", "entrypoint=" + entry + " setup=" + setup + "\n");
    if (entry < 1 || setup < 1) {
      setState("فشل تحضير السلسلة، حدّث الصفحة");
      appendText("log", "Userland entry point did not arm on this browser.\n");
      document.body.classList.add("fail");
      return;
    }

    setState("جارٍ تشغيل السلسلة… لو ظهرت رسالة عدم الاستجابة اختار متابعة وانتظر");
    var kernel = document.createElement("script");
    kernel.src = "./672kexploit.js";
    kernel.onerror = function () {
      setState("فشل تحميل السلسلة");
      document.body.classList.add("fail");
    };
    kernel.onload = function () {
      var result;
      try {
        result = KernelExploit672();
      } catch (error) {
        setState("فشل التهكير، أعد تشغيل الجهاز");
        appendText("log", (error && error.message ? error.message : String(error)) + "\n");
        document.body.classList.add("fail");
        return;
      }
      appendText("log", "KernelExploit672 -> " + result + "\n");
      // WebKitty treats 0, 91 and 179 as success (179 = already jailbroken).
      if (result !== 0 && result !== 91 && result !== 179) {
        setState("فشل التهكير، أعد تشغيل الجهاز");
        document.body.classList.add("fail");
        return;
      }
      // getPayload672 fetches the blob and then calls LoadPayload672 after
      // 500ms. LoadPayload672 is the step that really launches it, so the
      // success notice belongs to that call -- not to a blind timer.
      var realLoad = window.LoadPayload672;
      window.LoadPayload672 = function () {
        try {
          var out = realLoad.apply(this, arguments);
          if (window.payload_blob_len > 0) {
            window.jailbreakSuccess();
          } else {
            window.jailbreakFail("البايلود مش متحمل");
          }
          return out;
        } catch (error) {
          window.jailbreakFail("تعذر حقن البايلود");
          appendText("log", (error && error.message ? error.message : String(error)) + "\n");
          throw error;
        }
      };
      armWatchdog();
      try {
        getPayload672(payloadPath);
      } catch (error) {
        setState("فشل حقن البايلود");
        appendText("log", (error && error.message ? error.message : String(error)) + "\n");
        document.body.classList.add("fail");
        return;
      }
    };
    document.head.appendChild(kernel);
    return;
  }

  // The relapse entry file is a module and runs on import, which happens after
  // this script has finished setting everything up.
  setState("جارٍ تشغيل السلسلة… لو ظهرت رسالة عدم الاستجابة اختار متابعة وانتظر");
  armWatchdog();

  if (chain === "slopkit") {
    // Two chain files ship in this folder. Pick the one matching the firmware
    // range, then let it import its own unchanged sibling modules.
    var source = localStorage.getItem("exploitChain") === "6"
      ? "./chain_poops.js" : "./chain_lapse.js";
    var script = document.createElement("script");
    script.type = "module";
    script.src = source;
    script.onerror = function () {
      setState("فشل تحميل السلسلة");
      document.body.classList.add("fail");
    };
    document.head.appendChild(script);
  }
})();
