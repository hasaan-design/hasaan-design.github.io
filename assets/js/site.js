/* HASSAN STUDIO — site.js */
(function () {
  "use strict";

  var DEFAULTS = {
    site: {
      name: "HASSAN STUDIO", logo: "", whatsapp: "", waMessage: ""
    },
    categories: [], projects: [], services: []
  };

  var content = DEFAULTS;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }

  /* ---------- chrome ---------- */
  function initChrome() {
    var y = $("#year"); if (y) y.textContent = String(new Date().getFullYear());

    var header = $("#siteHeader");
    if (header) {
      var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 30); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    var burger = $("#burger"), nav = $("#nav");
    if (burger && nav) {
      var lockedY = 0;
      var setMenu = function (open) {
        nav.classList.toggle("open", open);
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        burger.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
        /* The page must not scroll behind the open panel: hold the body still while
           the menu is open, then put the visitor back exactly where they were. */
        var doc = document.documentElement;
        if (open) {
          lockedY = window.scrollY || window.pageYOffset || 0;
          doc.classList.add("nav-lock");
          document.body.style.top = (-lockedY) + "px";
        } else if (doc.classList.contains("nav-lock")) {
          doc.classList.remove("nav-lock");
          document.body.style.top = "";
          var backTo = lockedY;
          window.scrollTo(0, backTo);
          /* the document has height again only after the fixed body is released */
          requestAnimationFrame(function () { window.scrollTo(0, backTo); });
        }
      };
      burger.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
      $$("a", nav).forEach(function (a) {
        a.addEventListener("click", function () { setMenu(false); });
      });
      document.addEventListener("keydown", function (e) {
        if ((e.key === "Escape" || e.key === "Esc") && nav.classList.contains("open")) setMenu(false);
      });
      window.addEventListener("resize", function () {
        if (window.innerWidth > 1040 && nav.classList.contains("open")) setMenu(false);
      });
    }

    /* Reveal: anything inside the viewport gets shown, including a block an anchor
       jump, a restored scroll position or a fast flick moved straight past. A block
       can never stay invisible because an observer missed a frame. */
    var reveals = $$(".reveal");
    function sweep() {
      var vh = window.innerHeight || 0;
      reveals.forEach(function (n) {
        if (n.classList.contains("in")) return;
        var r = n.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > 0) n.classList.add("in");
      });
    }
    var ticking = false;
    function onSweep() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; sweep(); });
    }
    window.addEventListener("scroll", onSweep, { passive: true });
    window.addEventListener("resize", onSweep);
    window.addEventListener("hashchange", onSweep);
    window.addEventListener("load", sweep);
    sweep();

    if ("IntersectionObserver" in window) {
      // scrollspy
      var links = $$('.nav a[href^="#"]');
      var sections = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
      var spy = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (a) {
            a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id);
          });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach(function (s) { spy.observe(s); });
    } else {
      $$(".reveal").forEach(function (n) { n.classList.add("in"); });
    }
  }

  /* ---------- content ---------- */
  function loadContent() {
    return fetch("content.json?v=" + Date.now().toString(36), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        content = {
          site: Object.assign({}, DEFAULTS.site, j.site || {}),
          categories: Array.isArray(j.categories) ? j.categories : [],
          projects: Array.isArray(j.projects) ? j.projects : [],
          services: Array.isArray(j.services) ? j.services : []
        };
        return content;
      })
      .catch(function () {
        /* one flaky request should not leave the page with no services and an
           empty gallery: try once more before falling back to the defaults */
        return new Promise(function (res) { window.setTimeout(res, 700); })
          .then(function () { return fetch("content.json?v=" + Date.now().toString(36), { cache: "no-store" }); })
          .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
          .then(function (j) {
            content = {
              site: Object.assign({}, DEFAULTS.site, j.site || {}),
              categories: Array.isArray(j.categories) ? j.categories : [],
              projects: Array.isArray(j.projects) ? j.projects : [],
              services: Array.isArray(j.services) ? j.services : []
            };
            return content;
          })
          .catch(function () { return DEFAULTS; });
      });
  }

  /* ---------- brand ---------- */
  function initBrand() {
    var logo = String(content.site.logo || "").trim();
    [[$("#brandLogo"), $("#brandWord")], [$("#brandLogoFoot"), $("#brandWordFoot")]].forEach(function (pair) {
      var img = pair[0], word = pair[1];
      if (!img || !word) return;
      if (logo) {
        img.src = logo;
        img.classList.remove("hidden");
        word.classList.add("hidden");
      } else {
        img.classList.add("hidden");
        word.classList.remove("hidden");
      }
      img.addEventListener("error", function () {
        img.classList.add("hidden");
        word.classList.remove("hidden");
      });
    });
  }

  /* ---------- whatsapp ---------- */
  function initBanner() {
    var img = $("#brandBanner");
    if (!img) return;
    var src = String(content.site.banner || "").trim();
    if (src) img.src = src;
  }

  function waNumber() {
    var n = digits(content.site.whatsapp);
    return n.length >= 8 ? n : "";
  }
  function waLink(num, text) {
    return "https://wa.me/" + num + (text ? "?text=" + encodeURIComponent(text) : "");
  }

  function initWhatsApp() {
    var num = waNumber();
    var generic = String(content.site.waMessage || "").trim();
    $$("[data-wa]").forEach(function (a) {
      if (num) {
        a.href = waLink(num, generic);
        a.target = "_blank";
        a.rel = "noopener";
        a.removeAttribute("aria-disabled");
        a.addEventListener("click", function (e) { e.stopPropagation(); });
      } else {
        a.removeAttribute("href");
        a.setAttribute("aria-disabled", "true");
        a.addEventListener("click", function (e) { e.preventDefault(); });
      }
    });
    var note = $("#waNote");
    if (note) { if (num) note.classList.add("hidden"); else note.classList.remove("hidden"); }
  }

  /* ---------- services ---------- */
  function renderServices() {
    var host = $("#servicesList");
    if (!host) return;
    host.innerHTML = "";
    content.services.forEach(function (s, i) {
      var row = el("div", "svc");
      row.appendChild(el("span", "idx", ("0" + (i + 1)).slice(-2)));
      var mid = el("div");
      mid.appendChild(el("h3", null, s.title || ""));
      if (s.desc) mid.appendChild(el("p", null, s.desc));
      row.appendChild(mid);
      var side = el("div", "side");
      if (s.price && String(s.price).trim()) {
        side.appendChild(el("span", "price", String(s.price).trim()));
        if (s.note) side.appendChild(el("span", "price-note", s.note));
      } else {
        side.appendChild(el("span", "price-note", "السعر حسب الطلب"));
      }
      var arrow = el("span", "arrow");
      arrow.innerHTML = "&#8599;";
      side.appendChild(arrow);
      row.appendChild(side);
      host.appendChild(row);
    });
  }

  /* ---------- portfolio ---------- */
  /* A project record lives in content.json:
       {
         "id": "p-01",                                  optional, used for ordering only
         "title": "اسم المشروع",
         "category": "logos",                           one of categories[].id
         "cover": "assets/img/work/cover.jpg",           main image
         "summary": "وصف قصير",                          shown on the card
         "description": "وصف أطول",                      shown in the modal, falls back to summary
         "images": ["assets/img/work/02.jpg", "..."],    optional extra shots
         "client": "…", "year": "…", "scope": "…"        optional meta line in the modal
       }
     Nothing here invents a project: with projects: [] the section shows its
     empty state and no filter row at all. */
  /* Where the important part of a cover sits. A record can say "top", "bottom",
     "top left" … or give a CSS pair like "50% 30%". Nothing said means centre,
     which is what the site did before the field existed. */
  function focalPos(v) {
    var s = String(v == null ? "" : v).trim().toLowerCase();
    if (!s) return "";
    if (/^-?\d+(\.\d+)?%?\s+\d/.test(s)) return s;
    var x = "50%", y = "50%", ok = false;
    s.split(/\s+/).forEach(function (w) {
      if (w === "top") { y = "0%"; ok = true; }
      else if (w === "bottom") { y = "100%"; ok = true; }
      else if (w === "center" || w === "middle") { ok = true; }
      else if (w === "left") { x = "0%"; ok = true; }
      else if (w === "right") { x = "100%"; ok = true; }
    });
    return ok ? x + " " + y : "";
  }

  function catTitle(id) {
    var c = content.categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.title : "";
  }

  function emptyState(title, body, hint) {
    var box = el("div", "empty");
    var mark = el("div", "mark", "＋");
    mark.setAttribute("aria-hidden", "true");   /* a quiet mark, not a control */
    box.appendChild(mark);
    box.appendChild(el("h3", null, title));
    box.appendChild(el("p", null, body));
    if (hint) box.appendChild(el("p", "hint", hint));
    return box;
  }

  function shots(p) {
    var out = [];
    if (p.cover) out.push(p.cover);
    (Array.isArray(p.images) ? p.images : []).forEach(function (s) {
      if (s && out.indexOf(s) < 0) out.push(s);
    });
    return out;
  }

  function card(p) {
    var hasPage = !!(p.id && /^[a-z0-9][a-z0-9-]*$/.test(String(p.id)));
    var c = el(hasPage ? "a" : "div", "card-work");
    if (hasPage) c.href = "work/" + p.id + "/";
    var thumb = el("div", "thumb");
    /* the frame follows the artwork's own shape, so nothing is cropped to fit */
    if (p.ratio) thumb.style.aspectRatio = String(p.ratio);
    if (p.cover) {
      var img = el("img");
      img.src = p.cover;
      img.alt = p.title || "";
      img.loading = "lazy";
      img.decoding = "async";
      var fp = focalPos(p.focal);
      if (fp) img.style.objectPosition = fp;
      thumb.appendChild(img);
    } else {
      // a project added without an image gets a deliberate typographic tile
      thumb.className = "thumb thumb--empty";
      thumb.appendChild(el("span", null, String(p.title || "").trim().charAt(0) || "•"));
    }
    if (p.type === "sample") thumb.appendChild(el("span", "sample-tag", "نموذج عرض تجريبي"));
    var body = el("div", "body");
    body.appendChild(el("span", "cat", catTitle(p.category) || "مشروع"));
    body.appendChild(el("h3", null, p.title || ""));
    var short = p.summary || p.description || "";
    if (short) body.appendChild(el("p", null, short));
    c.appendChild(thumb);
    c.appendChild(body);
    return c;
  }

  function renderPortfolio() {
    var host = $("#portfolioBody"), filters = $("#filters");
    if (!host) return;
    var current = "all";
    var projects = (content.projects || []).filter(function (p) { return p && (p.title || p.cover); });

    function countIn(id) {
      return projects.filter(function (p) { return p.category === id; }).length;
    }

    if (filters) {
      filters.innerHTML = "";
      filters.hidden = projects.length === 0;   /* nothing to filter before the first project */
      if (projects.length) {
        var add = function (id, label, empty) {
          var b = el("button", "chip", label);
          b.type = "button";
          b.setAttribute("aria-pressed", String(id === current));
          if (empty) b.setAttribute("data-empty", "true");
          b.addEventListener("click", function () {
            current = id;
            $$(".chip", filters).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
            b.setAttribute("aria-pressed", "true");
            draw();
          });
          filters.appendChild(b);
        };
        add("all", "جميع الأعمال", false);
        content.categories.forEach(function (c) { add(c.id, c.title, countIn(c.id) === 0); });
      }
    }

    function draw() {
      host.innerHTML = "";
      var items = projects.filter(function (p) { return current === "all" || p.category === current; });
      if (items.length) {
        var g = el("div", "work-grid");
        /* mixed portrait, square and wide artwork: columns keep every frame whole */
        if (items.some(function (p) { return p.ratio; })) g.className = "work-grid work-grid--masonry";
        items.forEach(function (p) { g.appendChild(card(p)); });
        host.appendChild(g);
        return;
      }
      if (!projects.length) {
        host.appendChild(emptyState(
          "المعرض قيد التجهيز.",
          "تُعرض هنا مشاريع مختارة بصورها وتفاصيلها، مصنّفة حسب التخصص.",
          "للاستفسار عن أعمال حديثة، تواصل معنا عبر واتساب"
        ));
      } else {
        var name = catTitle(current);
        host.appendChild(emptyState(
          "لا يوجد عمل منشور هنا بعد.",
          name ? "لم ننشر أعمالًا في «" + name + "» حتى الآن." : "لم ننشر أعمالًا في هذا التخصص حتى الآن.",
          "اختر تصفية أخرى لترى بقية الأعمال"
        ));
      }
    }
    draw();
  }

  /* ---------- boot ---------- */
  function boot() {
    window.__hsReady = true;
    initChrome();
    loadContent().then(function () {
      initBrand();
      initBanner();
      initWhatsApp();
      renderServices();
      renderPortfolio();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
