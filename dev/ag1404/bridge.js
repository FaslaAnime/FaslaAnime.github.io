/* Arabic landing glue for the FW 14.04 one-button host. No exploit code here. */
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

  var fw = queryParam("fw") || "14.04";
  var fwEl = document.getElementById("agFw");
  if (fwEl) fwEl.textContent = fw;

  var isPs4 = /PlayStation\s+4/i.test(navigator.userAgent || "");
  var state = document.getElementById("state");
  if (!isPs4) {
    if (state) state.textContent = "شغّل الصفحة دي من متصفح السوني 4";
    return;
  }

  /* The 14.04 chain page lives in ../1404/ (static one-button host).
     It reads its own settings from the URL, so no query is passed here. */
  setTimeout(function () {
    try { location.replace("../1404/index.html"); } catch (e) { location.href = "../1404/index.html"; }
  }, 700);
})();
