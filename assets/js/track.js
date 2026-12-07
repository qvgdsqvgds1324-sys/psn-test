/* FCampers Прокат: цели Метрики и UTM-метки (общий трекер для всех страниц) */
(function () {
  /* ID счётчика задаётся на странице: window.__METRIKA_ID = 00000000;
     пока не задан, вызовы целей тихо игнорируются. */
  var ID = window.__METRIKA_ID || null;

  window.fcGoal = function (name) {
    try {
      if (ID && window.ym) window.ym(ID, "reachGoal", name);
    } catch (e) {}
  };

  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

  window.fcUtm = function () {
    try {
      var saved = sessionStorage.getItem("fc_utm");
      if (saved) return JSON.parse(saved);
    } catch (e) {}

    var data = {};
    try {
      var p = new URLSearchParams(location.search);
      UTM_KEYS.forEach(function (k) {
        var v = p.get(k);
        if (v) data[k.toUpperCase()] = v;
      });
      data.LANDING = location.href;
      if (document.referrer && document.referrer.indexOf(location.host) === -1) {
        data.REFERRER = document.referrer;
      }
      if (Object.keys(data).length) sessionStorage.setItem("fc_utm", JSON.stringify(data));
    } catch (e) {}
    return data;
  };

  document.addEventListener(
    "click",
    function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var tel = t.closest('a[href^="tel:"]');
      if (tel) window.fcGoal("tel_click");
      var wa = t.closest('a[href*="wa.me"]');
      if (wa) window.fcGoal("whatsapp_click");
    },
    true
  );
})();
