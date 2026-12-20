/*
 * Single page host. It detects the firmware, renders the firmware list and
 * hands off to the chain page that already exists in this folder. No exploit
 * code lives here, and nothing is preloaded: the chain page loads its own
 * files, so activation starts at once and the PS4 browser keeps its RAM.
 */
(function () {
  "use strict";

  /* The PS4 browser on older firmware has no URLSearchParams, so the host
     reads its own query string instead of assuming a modern WebKit. */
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

  // Must match the folders in this directory. Order matters: the narrow rows
  // (only: [...]) come before a wider range that would otherwise swallow them.
  var OPTIONS = [
    { fw: "4.50", label: "4.50 – 5.07", chain: "bpf", chainName: "BPF Double Free", min: 450, max: 507 },
    { fw: "6.00", label: "6.00 – 6.69", chain: "cssfontface", chainName: "CSSFontFace + Lapse", min: 600, max: 669 },
    { fw: "6.70", label: "6.70 – 6.72", chain: "badhoist", chainName: "BadHoist", min: 670, max: 672 },
    { fw: "7.00", label: "7.00 – 8.52", chain: "cssfontface", chainName: "CSSFontFace + Lapse", min: 700, max: 852 },
    { fw: "9.00", label: "9.00 – 9.60", chain: "psfree", chainName: "PSFree + Lapse", only: [900, 903, 904, 950, 951, 960] },
    { fw: "10.00", label: "10.00 – 11.02", chain: "cssfontface", chainName: "CSSFontFace + Lapse", min: 1000, max: 1102 },
    { fw: "11.50", label: "11.50 – 12.02", chain: "slopkit", chainName: "Slopkit Lapse", min: 1150, max: 1202 },
    { fw: "12.50", label: "12.50 – 13.00", chain: "slopkit", chainName: "Slopkit Netctrl", min: 1250, max: 1300 },
    { fw: "13.02", label: "13.02 – 13.52", chain: "relapse", chainName: "Slopkit Relapse", only: [1302, 1304, 1350, 1352] },
    { fw: "14.00", label: "14.00", chain: "afterglow", chainName: "Afterglow", only: [1400] },
    // 14.02 shares the 14.00 entry in the afterglow table (same kernel plan) and
    // GoldHEN 2.4b18.14 lists it, so the row is offered instead of "unsupported".
    { fw: "14.02", label: "14.02", chain: "afterglow", chainName: "Afterglow", only: [1402] },
    { fw: "14.04", label: "14.04", chain: "ag1404", chainName: "14.04hen + GoldHEN 2.4b19", only: [1404] }
  ];

  var deviceEl = document.getElementById("devDevice");
  var fwEl = document.getElementById("devFw");
  var stateEl = document.getElementById("devState");
  var noteEl = document.getElementById("chainNote");
  var listEl = document.getElementById("fwList");
  var button = document.getElementById("startBtn");
  var logEl = document.getElementById("log");

  function optionFor(number) {
    for (var i = 0; i < OPTIONS.length; i++) {
      var candidate = OPTIONS[i];
      if (candidate.only) {
        if (candidate.only.indexOf(number) !== -1) return candidate;
      } else if (number >= candidate.min && number <= candidate.max) {
        return candidate;
      }
    }
    return null;
  }

  function keyFor(major, minor) {
    return major + "." + (minor < 10 ? "0" + minor : String(minor));
  }

  function detect() {
    var ua = navigator.userAgent || "";
    var isPs4 = /PlayStation\s+4/i.test(ua);
    var match = /PlayStation\s+4[\/ ](\d+)\.([0-9a-fA-F]+)/.exec(ua);
    var key = null;
    var number = null;
    var option = null;

    if (match) {
      var major = match[1];
      // Most consoles send the minor in decimal (9.03, 13.52). A few report it
      // in hex (13.34 for 13.52), so try decimal first and hex second.
      var readings = [parseInt(match[2], 10), parseInt(match[2], 16)];
      for (var r = 0; r < readings.length && !option; r++) {
        var minor = readings[r];
        if (isNaN(minor)) continue;
        var found = optionFor(parseInt(major, 10) * 100 + minor);
        if (found) {
          option = found;
          key = keyFor(major, minor);
          number = parseInt(major, 10) * 100 + minor;
        }
      }
      if (!key) {
        key = keyFor(major, readings[0]);
        number = parseInt(major, 10) * 100 + readings[0];
      }
    }

    return { isPs4: isPs4, key: key, number: number, option: option };
  }

  var detected = detect();

  // A bookmark can carry ?fw=13.52 when the user agent is not recognised.
  var forcedFw = queryParam("fw");
  if (forcedFw) {
    var fm = /^(\d+)\.([0-9a-fA-F]+)$/.exec(forcedFw.trim());
    if (fm) {
      var fmMajor = parseInt(fm[1], 10);
      var fmNumber = fmMajor * 100 + parseInt(fm[2], 10);
      var fmOption = optionFor(fmNumber) ||
        optionFor(fmMajor * 100 + parseInt(fm[2], 16));
      if (fmOption) {
        detected = { isPs4: true, key: forcedFw.trim(), number: fmNumber, option: fmOption };
      }
    }
  }

  var selected = 0;

  if (detected.option) {
    selected = OPTIONS.indexOf(detected.option);
  } else {
    // A bookmark can carry ?chain= when the detection misses.
    var forced = queryParam("chain");
    if (forced) {
      for (var f = 0; f < OPTIONS.length; f++) {
        if (OPTIONS[f].chain === forced) { selected = f; break; }
      }
    }
  }

  function render() {
    var html = "";
    for (var i = 0; i < OPTIONS.length; i++) {
      html += '<button class="row" type="button" data-i="' + i + '">' +
        '<span class="row-range" dir="ltr">' + OPTIONS[i].label + "</span>" +
        '<span class="row-chain">' + OPTIONS[i].chainName + "</span>" +
        "</button>";
    }
    listEl.innerHTML = html;
    mark();
  }

  function mark() {
    var rows = listEl.getElementsByTagName("button");
    for (var i = 0; i < rows.length; i++) {
      var on = i === selected;
      rows[i].className = on ? "row sel" : "row";
      rows[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var option = OPTIONS[selected];
    // The range is Latin digits with an en dash, so it sits in its own LTR
    // span. Without that the Arabic text order flips it to 13.52 – 13.02.
    var range = '<span dir="ltr">' + option.label + "</span>";
    if (noteEl) noteEl.innerHTML = option.chainName + " — " + range;
    if (button) button.innerHTML = "فعّل التهكير (" + range + ")";
  }

  function targetFor(option, fw) {
    if (option.chain === "bpf") {
      return "./bpf/index.html?fw=" + encodeURIComponent(fw) + "&payload=goldhen";
    }
    if (option.chain === "afterglow") {
      return "./ag/index.html?fw=" + encodeURIComponent(fw) + "&payload=goldhen";
    }
    if (option.chain === "ag1404") {
      return "./ag1404/index.html?fw=" + encodeURIComponent(fw) + "&payload=goldhen";
    }
    return "./jb/" + option.chain + "/index.html?fw=" + encodeURIComponent(fw) +
      "&payload=goldhen";
  }

  function start() {
    var option = OPTIONS[selected];
    // Use the firmware read from the console when it matches this option.
    var fw = (detected.option === option && detected.key) ? detected.key : option.fw;
    var target = targetFor(option, fw);

    button.disabled = true;
    button.textContent = "جارٍ الفتح…";
    logEl.textContent = "النسخة: " + fw + "\nالسلسلة: " + option.chainName + "\nجارٍ فتح صفحة السلسلة…";
    stateEl.textContent = "جارٍ التشغيل";
    if (typeof window.masryToast === "function") {
      window.masryToast("wait", "جارٍ التفعيل", option.chainName + " — " + fw, 4000);
    }

    // No preload and no delay: the chain page is the next request.
    location.href = target;
  }

  render();

  deviceEl.textContent = detected.isPs4 ? "PlayStation 4" : "متصفح عادي";
  fwEl.textContent = detected.key || "…";
  if (!detected.isPs4) {
    stateEl.textContent = "شغّله من متصفح السوني";
  } else if (!detected.option) {
    stateEl.textContent = "النسخة دي مش مدعومة";
  } else {
    stateEl.textContent = "جاهز";
  }

  listEl.addEventListener("click", function (event) {
    var node = event.target;
    while (node && node !== listEl && node.tagName !== "BUTTON") node = node.parentNode;
    if (!node || node === listEl) return;
    selected = Number(node.getAttribute("data-i")) || 0;
    mark();
  });

  button.addEventListener("click", start);

  // The controller starts on the first focusable element on the console.
  if (detected.isPs4) {
    setTimeout(function () { try { button.focus(); } catch (e) {} }, 100);
  }
})();
