/* HASSAN STUDIO — project detail page
   Re-wires the enquiry button from content.json so a config change (number or
   message) reaches every project page without regenerating anything. */
(function () {
  "use strict";
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  var root = document.documentElement;
  var slug = root.getAttribute("data-project") || "";
  var btn = document.getElementById("waProject");
  if (!btn || !slug) return;

  fetch("/content.json?t=" + Date.now().toString(36), { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (j) {
      var site = (j && j.site) || {};
      var num = digits(site.whatsapp);
      var tpl = String(site.waProjectMessage || "");
      var rec = ((j && j.projects) || []).filter(function (p) { return p && p.id === slug; })[0];
      var title = rec ? rec.title : (document.querySelector(".work-title") || {}).textContent || "";
      if (num.length >= 8 && tpl) {
        btn.href = "https://wa.me/" + num + "?text=" + encodeURIComponent(tpl.replace("{title}", String(title).trim()));
      } else {
        btn.removeAttribute("href");
      }
    })
    .catch(function () { /* static href from the build stays in place */ });
})();
