/* HASSAN STUDIO — site.js */
(function () {
  "use strict";

  var DEFAULTS = {
    site: { name: "HASSAN STUDIO", logo: "", whatsapp: "", formEnabled: false, waMessage: "" },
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
      burger.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        burger.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
      });
      $$("a", nav).forEach(function (a) {
        a.addEventListener("click", function () {
          nav.classList.remove("open");
          burger.setAttribute("aria-expanded", "false");
        });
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
      .catch(function () { return DEFAULTS; });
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

  function initWhatsApp() {
    var btn = $("#waButton");
    if (!btn) return;
    var num = digits(content.site.whatsapp);
    if (num.length >= 8) {
      btn.href = "https://wa.me/" + num + (content.site.waMessage ? "?text=" + encodeURIComponent(content.site.waMessage) : "");
      btn.target = "_blank";
      btn.rel = "noopener";
      btn.removeAttribute("aria-disabled");
      var n = $("#waNote"); if (n) n.classList.add("hidden");
    } else {
      btn.removeAttribute("href");
      btn.setAttribute("aria-disabled", "true");
      btn.addEventListener("click", function (e) { e.preventDefault(); });
    }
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
  function catTitle(id) {
    var c = content.categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.title : "";
  }

  function emptyState(title, body, hint) {
    var box = el("div", "empty");
    box.appendChild(el("div", "mark", "＋"));
    box.appendChild(el("h3", null, title));
    box.appendChild(el("p", null, body));
    if (hint) box.appendChild(el("p", "hint", hint));
    return box;
  }

  function card(p) {
    var c = el("article", "card-work");
    var thumb = el("div", "thumb");
    if (p.cover) {
      var img = el("img");
      img.src = p.cover;
      img.alt = p.title || "";
      img.loading = "lazy";
      img.decoding = "async";
      thumb.appendChild(img);
    } else {
      // a project added without an image gets a deliberate typographic tile
      thumb.className = "thumb thumb--empty";
      thumb.appendChild(el("span", null, String(p.title || "").trim().charAt(0) || "•"));
    }
    var body = el("div", "body");
    body.appendChild(el("span", "cat", catTitle(p.category) || "مشروع"));
    body.appendChild(el("h3", null, p.title || ""));
    if (p.summary) body.appendChild(el("p", null, p.summary));
    c.appendChild(thumb);
    c.appendChild(body);
    c.tabIndex = 0;
    c.setAttribute("role", "button");
    c.addEventListener("click", function () { openProject(p); });
    c.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProject(p); }
    });
    return c;
  }

  var lastFocus = null;

  function openProject(p) {
    var m = $("#projectModal");
    if (!m) return;
    lastFocus = document.activeElement;
    var img = $("#mImg");
    if (p.cover) { img.src = p.cover; img.alt = p.title || ""; img.style.display = ""; }
    else { img.removeAttribute("src"); img.style.display = "none"; }
    $("#mCat").textContent = catTitle(p.category);
    $("#mTitle").textContent = p.title || "";
    var meta = [];
    if (p.client) meta.push(p.client);
    if (p.year) meta.push(p.year);
    if (p.scope) meta.push(p.scope);
    $("#mMeta").textContent = meta.join("  ·  ");
    $("#mDesc").textContent = p.description || p.summary || "";
    m.setAttribute("open", "open");
    document.body.style.overflow = "hidden";
    var c = $(".modal-close", m); if (c) c.focus();
  }
  function closeProject() {
    var m = $("#projectModal");
    if (!m) return;
    m.removeAttribute("open");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    lastFocus = null;
  }

  function renderPortfolio() {
    var host = $("#portfolioBody"), filters = $("#filters");
    if (!host) return;
    var current = "all";

    if (filters) {
      filters.innerHTML = "";
      var add = function (id, label) {
        var b = el("button", "chip", label);
        b.type = "button";
        b.setAttribute("aria-pressed", String(id === current));
        b.addEventListener("click", function () {
          current = id;
          $$(".chip", filters).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          draw();
        });
        filters.appendChild(b);
      };
      add("all", "كل الأعمال");
      content.categories.forEach(function (c) { add(c.id, c.title); });
    }

    function draw() {
      host.innerHTML = "";
      var items = content.projects.filter(function (p) { return current === "all" || p.category === current; });
      if (items.length) {
        var g = el("div", "work-grid");
        items.forEach(function (p) { g.appendChild(card(p)); });
        host.appendChild(g);
        return;
      }
      if (!content.projects.length) {
        host.appendChild(emptyState(
          "المعرض قيد التجهيز.",
          "تُنشر هنا مشاريع مختارة بصورها وتفاصيلها، مصنّفة حسب التخصص.",
          "للاستفسار عن أعمال حديثة، تواصل معنا عبر واتساب"
        ));
      } else {
        host.appendChild(emptyState(
          "لا يوجد عمل منشور في هذا التخصص.",
          "لم ننشر أعمالًا في هذا التخصص حتى الآن.",
          "اختر تصفية أخرى لترى بقية الأعمال"
        ));
      }
    }
    draw();
  }

  /* ---------- form ---------- */
  function initForm() {
    var panel = $("#formPanel"), form = $("#requestForm"), submit = $("#formSubmit");
    if (!panel || !form) return;
    var key = String(content.site.formKey || "").trim();
    var live = content.site.formEnabled === true && key.length > 10;

    var select = $("#fType");
    select.innerHTML = "";
    content.services.forEach(function (s) {
      var o = el("option", null, s.title || "");
      o.value = s.title || "";
      select.appendChild(o);
    });

    if (!live) {
      // built and styled, but inert: nothing is sent and no destination exists in the page
      if (submit) {
        submit.setAttribute("disabled", "disabled");
        submit.setAttribute("aria-disabled", "true");
      }
      var fn = $("#formNote"); if (fn) fn.classList.remove("hidden");
      form.addEventListener("submit", function (e) { e.preventDefault(); });
      return;
    }

    var fnote = $("#formNote"); if (fnote) fnote.classList.add("hidden");

    function mark(input, bad) {
      var f = input.closest(".field");
      if (f) f.classList.toggle("invalid", !!bad);
      return !bad;
    }
    function done(kind, msg) {
      var box = $("#formStatus");
      if (!box) return;
      box.className = "form-status show " + kind;
      box.textContent = msg;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("#fName"), phone = $("#fPhone"), type = $("#fType"), details = $("#fDetails");
      var ok = true;
      ok = mark(name, name.value.trim().length < 2) && ok;
      ok = mark(phone, digits(phone.value).length < 8) && ok;
      ok = mark(type, !type.value) && ok;
      ok = mark(details, details.value.trim().length < 10) && ok;
      if (!ok) { var f = $(".field.invalid input,.field.invalid select,.field.invalid textarea"); if (f) f.focus(); return; }

      var payload = {
        access_key: key,
        subject: "طلب مشروع جديد — " + (name.value.trim() || "HASSAN STUDIO"),
        from_name: "موقع HASSAN STUDIO",
        name: name.value.trim(),
        whatsapp: phone.value.trim(),
        service: type.value,
        details: details.value.trim()
      };
      var bot = $("#fBot");
      if (bot) payload.botcheck = bot.checked ? "1" : "";

      if (submit) { submit.setAttribute("disabled", "disabled"); submit.setAttribute("aria-disabled", "true"); }
      done("info", "جارٍ الإرسال…");

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, body: j }; }); })
        .then(function (res) {
          if (res.ok && res.body && res.body.success) {
            form.reset();
            done("ok", "تم إرسال الطلب. سنرد عليك على واتساب.");
          } else {
            done("err", "لم يصل الطلب. حاول مرة أخرى بعد قليل.");
          }
        })
        .catch(function () {
          done("err", "لم يصل الطلب. تحقق من الاتصال وحاول مرة أخرى.");
        })
        .then(function () {
          if (submit) { submit.removeAttribute("disabled"); submit.removeAttribute("aria-disabled"); }
        });
    });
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
      initForm();
      var m = $("#projectModal");
      if (m) {
        $$("[data-close]", m).forEach(function (b) { b.addEventListener("click", closeProject); });
        m.addEventListener("keydown", function (e) {
          if (e.key !== "Tab") return;
          var f = $$("button,[href],input,select,textarea,[tabindex]", m).filter(function (n) {
            return n.tabIndex > -1 && (n.offsetWidth || n.offsetHeight);
          });
          if (!f.length) return;
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && m.hasAttribute("open")) closeProject();
        });
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
