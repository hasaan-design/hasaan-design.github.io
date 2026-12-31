/* حسان علي — site.js */
(function () {
  "use strict";

  var DEFAULTS = {
    updated: "0",
    site: {
      name: "حسان علي",
      whatsapp: "201149150269",
      email: "mzyka9846@gmail.com",
      facebook: "",
      instagram: "",
      waMessage: "مرحبًا حسان، شاهدت موقعك وأريد طلب تصميم."
    },
    categories: [],
    projects: [],
    services: []
  };

  var state = { content: DEFAULTS, wa: "https://wa.me/201149150269" };

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function waLink(number, text) {
    var n = String(number || "").replace(/\D/g, "");
    var base = "https://wa.me/" + n;
    return text ? base + "?text=" + encodeURIComponent(text) : base;
  }
  function toast(msg) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  /* ---------- chrome ---------- */
  function initChrome() {
    var y = $("#year");
    if (y) y.textContent = String(new Date().getFullYear());

    var header = $("#siteHeader");
    if (header) {
      var onScroll = function () {
        header.classList.toggle("is-stuck", window.scrollY > 24);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    var toggle = $("#navToggle"), nav = $("#nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
      });
      $$("a", nav).forEach(function (a) {
        a.addEventListener("click", function () {
          nav.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
      $$(".reveal").forEach(function (n) { io.observe(n); });
    } else {
      $$(".reveal").forEach(function (n) { n.classList.add("in"); });
    }
  }

  /* ---------- content ---------- */
  function loadContent() {
    var stamp = Date.now().toString(36);
    return fetch("content.json?v=" + stamp, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (json) {
        state.content = {
          site: Object.assign({}, DEFAULTS.site, json.site || {}),
          categories: Array.isArray(json.categories) ? json.categories : [],
          projects: Array.isArray(json.projects) ? json.projects : [],
          services: Array.isArray(json.services) ? json.services : []
        };
        return state.content;
      })
      .catch(function () { return DEFAULTS; });
  }

  function initLinks() {
    var site = state.content.site;
    state.wa = waLink(site.whatsapp, site.waMessage);
    $$("[data-social]").forEach(function (a) {
      var key = a.getAttribute("data-social");
      var url = site[key];
      if (url) {
        a.href = url;
        a.removeAttribute("data-social");
      } else {
        var span = el("span", "soon", "يُضاف قريبًا");
        span.style.color = "var(--muted-2)";
        span.style.fontSize = "12.5px";
        a.replaceWith(span);
      }
    });
    $$("[data-social-card]").forEach(function (card) {
      var key = card.getAttribute("data-social-card");
      var url = site[key];
      var target = $('[data-social-text="' + key + '"]', card);
      if (url && target) {
        var link = el("a", "gold", url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""));
        link.href = url; link.target = "_blank"; link.rel = "noopener";
        target.replaceWith(link);
      }
    });
  }

  /* ---------- cards ---------- */
  function projectCard(p, cats) {
    var cat = cats.filter(function (c) { return c.id === p.category; })[0];
    var card = el("article", "card-work reveal");
    var thumb = el("div", "thumb");
    if (p.cover) {
      var img = el("img");
      img.src = p.cover;
      img.alt = p.title || "مشروع";
      img.loading = "lazy";
      thumb.appendChild(img);
    } else {
      var ph = el("div", "empty-tile");
      ph.style.border = "0";
      ph.appendChild(el("span", "mark", "ح"));
      thumb.appendChild(ph);
    }
    var body = el("div", "body");
    body.appendChild(el("span", "cat", cat ? cat.title : "مشروع"));
    body.appendChild(el("h3", null, p.title || "بدون عنوان"));
    if (p.summary) body.appendChild(el("p", null, p.summary));
    var more = el("span", "more");
    more.innerHTML = "شوف التفاصيل <span aria-hidden='true'>←</span>";
    body.appendChild(more);
    card.appendChild(thumb);
    card.appendChild(body);
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.addEventListener("click", function () { openProject(p, cat); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProject(p, cat); }
    });
    return card;
  }

  function emptyTile(title, note) {
    var d = el("div", "empty-tile");
    d.appendChild(el("span", "mark", "ح"));
    d.appendChild(el("b", null, title || "مساحة مخصصة للأعمال"));
    d.appendChild(el("span", null, note || "أول مشروع في القسم ده هيظهر هنا بمجرد إضافته."));
    return d;
  }

  /* ---------- project modal ---------- */
  function openProject(p, cat) {
    var m = $("#projectModal");
    if (!m) return;
    var img = $("#mImg");
    if (p.cover) { img.src = p.cover; img.alt = p.title || ""; img.style.display = ""; }
    else { img.removeAttribute("src"); img.style.display = "none"; }
    $("#mCat").textContent = cat ? cat.title : "";
    $("#mTitle").textContent = p.title || "";
    var meta = [];
    if (p.client) meta.push("العميل: " + p.client);
    if (p.year) meta.push("السنة: " + p.year);
    if (p.scope) meta.push("النطاق: " + p.scope);
    $("#mMeta").textContent = meta.join(" · ");
    $("#mDesc").textContent = p.description || p.summary || "";
    m.setAttribute("open", "open");
    document.body.style.overflow = "hidden";
    var close = $(".modal-close", m);
    if (close) close.focus();
  }
  function closeProject() {
    var m = $("#projectModal");
    if (!m) return;
    m.removeAttribute("open");
    document.body.style.overflow = "";
  }

  /* ---------- home ---------- */
  function renderFeatured() {
    var grid = $("#featuredGrid"), empty = $("#featuredEmpty");
    if (!grid) return;
    var cats = state.content.categories;
    var list = state.content.projects.slice().sort(function (a, b) {
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    }).slice(0, 3);
    grid.innerHTML = "";
    if (!list.length) {
      grid.style.display = "none";
      if (empty) {
        var box = el("div", "empty-work reveal");
        box.appendChild(el("span", "tag", "قريبًا"));
        box.appendChild(el("h3", null, "معرض الأعمال لسه بيتجهّز"));
        box.appendChild(el("p", null, "كل قسم من السبعة له مكانه جاهز. أول ما تُضاف الأعمال هتظهر هنا بصور كبيرة وتفاصيل كاملة — من غير أي أعمال أو تقييمات وهمية."));
        var a = el("a", "btn btn-sm mt-1", "شوف الأقسام");
        a.href = "portfolio.html";
        box.appendChild(a);
        empty.appendChild(box);
        if ("IntersectionObserver" in window) box.classList.add("in");
      }
      return;
    }
    if (empty) empty.innerHTML = "";
    grid.style.display = "";
    list.forEach(function (p) { grid.appendChild(projectCard(p, cats)); });
    $$(".reveal", grid).forEach(function (n) { n.classList.add("in"); });
  }

  function renderServices(target) {
    var host = $(target);
    if (!host) return;
    var svcs = state.content.services;
    host.innerHTML = "";
    if (!svcs.length) {
      host.innerHTML = '<p class="muted">الخدمات هتظهر هنا بعد إضافتها من لوحة الإدارة.</p>';
      return;
    }
    svcs.forEach(function (s, i) {
      var row = el("div", "svc");
      row.appendChild(el("span", "idx", ("0" + (i + 1)).slice(-2)));
      var mid = el("div");
      mid.appendChild(el("h3", null, s.title || ""));
      if (s.desc) mid.appendChild(el("p", null, s.desc));
      row.appendChild(mid);
      var price = el("div", "price");
      if (s.price && String(s.price).trim()) {
        price.appendChild(el("b", null, String(s.price).trim()));
        price.appendChild(el("span", null, s.note || "يُحدَّد نطاق العمل قبل البدء"));
      } else {
        price.appendChild(el("b", null, "حسب المشروع"));
        price.appendChild(el("span", null, "السعر يُحدَّد بعد معرفة التفاصيل"));
      }
      var link = el("a", null, "اطلب عرض سعر ←");
      link.href = "request.html?type=" + encodeURIComponent(s.title || "");
      price.appendChild(link);
      row.appendChild(price);
      host.appendChild(row);
    });
  }

  /* ---------- portfolio page ---------- */
  function renderPortfolio() {
    var host = $("#portfolioBody"), filters = $("#filters");
    if (!host) return;
    var cats = state.content.categories, projects = state.content.projects;
    var current = new URLSearchParams(location.search).get("cat") || "all";

    if (filters) {
      filters.innerHTML = "";
      var mk = function (id, label) {
        var b = el("button", "chip", label);
        b.type = "button";
        b.setAttribute("aria-pressed", String(id === current));
        b.addEventListener("click", function () {
          current = id;
          $$(".chip", filters).forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          draw();
          var head = $("#portfolioBody");
          if (head) window.scrollTo({ top: head.getBoundingClientRect().top + window.scrollY - 100, behavior: "smooth" });
        });
        filters.appendChild(b);
      };
      mk("all", "الكل");
      cats.forEach(function (c) { mk(c.id, c.title); });
    }

    function draw() {
      host.innerHTML = "";
      var shown = cats.filter(function (c) { return current === "all" || c.id === current; });
      if (!shown.length) {
        host.appendChild(el("p", "muted", "مفيش أقسام متاحة حاليًا."));
        return;
      }
      shown.forEach(function (c) {
        var block = el("section", "cat-block");
        block.id = "cat-" + c.id;
        var head = el("div", "cat-head");
        var left = el("div");
        left.appendChild(el("h2", null, c.title));
        head.appendChild(left);
        if (c.desc) head.appendChild(el("p", null, c.desc));
        block.appendChild(head);
        var items = projects.filter(function (p) { return p.category === c.id; });
        if (items.length) {
          var g = el("div", "work-grid");
          items.forEach(function (p) { g.appendChild(projectCard(p, cats)); });
          block.appendChild(g);
        } else {
          block.appendChild(emptyTile("مساحة مخصصة لأعمال القسم", "أول مشروع في القسم ده هيظهر هنا بصور كبيرة وتفاصيل كاملة."));
        }
        host.appendChild(block);
      });
    }
    draw();
  }

  /* ---------- request form ---------- */
  function initForm() {
    var form = $("#requestForm");
    if (!form) return;
    var site = state.content.site;

    var select = $("#fType");
    if (select && select.options.length <= 1) {
      state.content.services.forEach(function (s) {
        var o = el("option", null, s.title || "");
        o.value = s.title || "";
        select.appendChild(o);
      });
      state.content.categories.forEach(function (c) {
        if (!state.content.services.some(function (s) { return s.title === c.title; })) {
          var o2 = el("option", null, c.title || "");
          o2.value = c.title || "";
          select.appendChild(o2);
        }
      });
      var o3 = el("option", null, "حاجة تانية");
      o3.value = "حاجة تانية";
      select.appendChild(o3);
      var pre = new URLSearchParams(location.search).get("type");
      if (pre) {
        Array.prototype.forEach.call(select.options, function (o) {
          if (o.value === pre) select.value = pre;
        });
      }
    }

    function mark(input, bad) {
      var f = input.closest(".field");
      if (f) f.classList.toggle("invalid", !!bad);
      return !bad;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("#fName"), phone = $("#fPhone"), type = $("#fType"), details = $("#fDetails"), budget = $("#fBudget");
      var ok = true;
      ok = mark(name, !name.value.trim() || name.value.trim().length < 2) && ok;
      var digits = (phone.value || "").replace(/\D/g, "");
      ok = mark(phone, digits.length < 8) && ok;
      ok = mark(type, !type.value) && ok;
      ok = mark(details, (details.value || "").trim().length < 10) && ok;
      if (!ok) {
        var first = $(".field.invalid input, .field.invalid select, .field.invalid textarea");
        if (first) first.focus();
        return;
      }

      var lines = [
        "طلب تصميم جديد",
        "الاسم: " + name.value.trim(),
        "رقم الواتساب: " + phone.value.trim(),
        "نوع التصميم: " + type.value
      ];
      if (budget.value.trim()) lines.push("الميزانية: " + budget.value.trim());
      lines.push("التفاصيل: " + details.value.trim());
      var msg = lines.join("\n");
      var url = waLink(site.whatsapp, msg);

      var preview = $("#msgPreview");
      if (preview) preview.textContent = msg;
      var sendWa = $("#sendWa");
      if (sendWa) sendWa.href = url;
      var sendMail = $("#sendMail");
      if (sendMail) {
        sendMail.href = "mailto:" + site.email +
          "?subject=" + encodeURIComponent("طلب تصميم — " + name.value.trim()) +
          "&body=" + encodeURIComponent(msg);
      }
      var done = $("#donePanel"), panel = $("#formPanel");
      if (done) done.hidden = false;
      if (panel) panel.hidden = true;
      if (done) done.scrollIntoView({ behavior: "smooth", block: "center" });
      window.open(url, "_blank", "noopener");
      toast("تم تجهيز الرسالة — اضغط إرسال في واتساب");
    });

    $$(".field input, .field select, .field textarea", form).forEach(function (i) {
      i.addEventListener("input", function () { mark(i, false); });
      i.addEventListener("change", function () { mark(i, false); });
    });

    var copy = $("#copyMsg");
    if (copy) copy.addEventListener("click", function () {
      var text = $("#msgPreview").textContent || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast("تم نسخ الرسالة"); },
          function () { toast("مش قادر أنسخ — حدد النص وانسخه يدويًا"); });
      } else {
        toast("حدد النص وانسخه يدويًا");
      }
    });
    var again = $("#editAgain");
    if (again) again.addEventListener("click", function () {
      var done = $("#donePanel"), panel = $("#formPanel");
      if (done) done.hidden = true;
      if (panel) panel.hidden = false;
      var n = $("#fName"); if (n) n.focus();
    });
  }

  /* ---------- modal wiring ---------- */
  function initModal() {
    var m = $("#projectModal");
    if (!m) return;
    $$("[data-close]", m).forEach(function (b) { b.addEventListener("click", closeProject); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && m.hasAttribute("open")) closeProject();
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    initChrome();
    loadContent().then(function () {
      initLinks();
      renderFeatured();
      renderServices("#servicesList");
      renderPortfolio();
      initForm();
      initModal();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
