/* لوحة إدارة الموقع — تعمل مباشرة مع GitHub */
(function () {
  "use strict";

  var OWNER = "hasaan-design";
  var REPO = "hasaan-design.github.io";
  var BRANCH = "main";
  var FILE = "content.json";
  var KEY = "hasaan_gh_token";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var token = localStorage.getItem(KEY) || "";
  var content = null;
  var sha = null;

  /* ---------- helpers ---------- */
  function status(msg, kind) {
    var el = $("#status");
    if (!el) return;
    el.className = "status show " + (kind || "info");
    el.textContent = msg;
    if (kind === "ok") setTimeout(function () { el.classList.remove("show"); }, 6000);
  }
  function gateStatus(msg, kind) {
    var el = $("#gateStatus");
    el.className = "status show " + (kind || "info");
    el.textContent = msg;
  }
  function b64encodeUtf8(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64decodeUtf8(b64) {
    var bin = atob(String(b64).replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    }, opts.headers || {});
    return fetch("https://api.github.com" + path, opts).then(function (r) {
      return r.text().then(function (t) {
        var body = null;
        try { body = t ? JSON.parse(t) : null; } catch (e) { body = { message: t }; }
        if (!r.ok) {
          var m = (body && body.message) || ("HTTP " + r.status);
          var err = new Error(m);
          err.status = r.status;
          throw err;
        }
        return body;
      });
    });
  }

  /* ---------- content ---------- */
  function loadContent() {
    return api("/repos/" + OWNER + "/" + REPO + "/contents/" + FILE + "?ref=" + BRANCH)
      .then(function (res) {
        sha = res.sha;
        var json = JSON.parse(b64decodeUtf8(res.content));
        json.projects = Array.isArray(json.projects) ? json.projects : [];
        json.services = Array.isArray(json.services) ? json.services : [];
        json.categories = Array.isArray(json.categories) ? json.categories : [];
        json.site = json.site || {};
        content = json;
        return content;
      });
  }

  function saveContent(message) {
    content.updated = new Date().toISOString();
    var body = {
      message: message || "تحديث المحتوى من لوحة الإدارة",
      content: b64encodeUtf8(JSON.stringify(content, null, 2)),
      branch: BRANCH
    };
    if (sha) body.sha = sha;
    return api("/repos/" + OWNER + "/" + REPO + "/contents/" + FILE, {
      method: "PUT",
      body: JSON.stringify(body)
    }).then(function (res) {
      sha = res.content.sha;
      return res;
    });
  }

  /* ---------- image ---------- */
  function fileToResizedBase64(file, maxW) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var w = Math.min(maxW || 1600, img.naturalWidth);
        var h = Math.round(img.naturalHeight * w / img.naturalWidth);
        var c = document.createElement("canvas");
        c.width = w; c.height = h;
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        var data = c.toDataURL("image/jpeg", 0.85).split(",")[1];
        resolve({ base64: data, width: w, height: h });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("الصورة مش مقروءة")); };
      img.src = url;
    });
  }

  function uploadImage(file) {
    status("جارٍ رفع الصورة…", "info");
    return fileToResizedBase64(file, 1600).then(function (out) {
      var name = "work-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6) + ".jpg";
      var path = "assets/img/work/" + name;
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
        method: "PUT",
        body: JSON.stringify({ message: "إضافة صورة مشروع", content: out.base64, branch: BRANCH })
      }).then(function () { return path; });
    });
  }

  function uploadBrandFile(file) {
    var isSvg = /svg/i.test(file.type) || /\.svg$/i.test(file.name || "");
    status("جارٍ رفع اللوجو…", "info");
    var ready;
    if (isSvg) {
      ready = new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () { resolve({ base64: String(fr.result).split(",")[1] }); };
        fr.onerror = function () { reject(new Error("الملف مش مقروء")); };
        fr.readAsDataURL(file);
      });
    } else {
      ready = fileToResizedBase64(file, 900);
    }
    return ready.then(function (out) {
      var ext = isSvg ? "svg" : "png";
      var path = "assets/img/brand/logo." + ext;
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
        method: "PUT",
        body: JSON.stringify({ message: "تحديث اللوجو", content: out.base64, branch: BRANCH })
      }).then(function () { return path + "?v=" + Date.now().toString(36); });
    });
  }

  function uploadBanner(file) {
    status("جارٍ رفع صورة البانر…", "info");
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result).split(",")[1]); };
      fr.onerror = function () { reject(new Error("الملف مش مقروء")); };
      fr.readAsDataURL(file);
    }).then(function (b64) {
      var ext = /\.png$/i.test(file.name) ? "png" : "jpg";
      var path = "assets/img/brand/hassan-studio-banner." + ext;
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
        method: "PUT",
        body: JSON.stringify({ message: "تحديث صورة البانر", content: b64, branch: BRANCH })
      }).then(function () { return path + "?v=" + Date.now().toString(36); });
    });
  }

  /* ---------- projects ---------- */
  function catName(id) {
    var c = content.categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.title : id || "";
  }

  function renderProjects() {
    var host = $("#projectList");
    host.innerHTML = "";
    if (!content.projects.length) {
      host.innerHTML = '<p class="small muted">مفيش أعمال مضافة. اضغط "+ مشروع جديد" وأضف أول مشروع.</p>';
      return;
    }
    content.projects.forEach(function (p, i) {
      var row = document.createElement("div");
      row.className = "pitem";
      var img = "";
      if (p.cover) img = '<img src="' + p.cover + '" alt="">';
      else img = '<img alt="" style="background:#1a1a18">';
      row.innerHTML = img +
        '<div class="t"><b></b><span></span></div>' +
        '<div class="acts"><button class="btn btn-sm" data-edit="' + i + '" type="button">تعديل</button>' +
        '<button class="btn btn-sm btn-danger" data-del="' + i + '" type="button">حذف</button></div>';
      $("b", row).textContent = p.title || "بدون عنوان";
      $("span", row).textContent = catName(p.category) + (p.featured ? " · في الرئيسية" : "");
      host.appendChild(row);
    });
    $$("[data-edit]", host).forEach(function (b) {
      b.addEventListener("click", function () { editProject(Number(b.getAttribute("data-edit"))); });
    });
    $$("[data-del]", host).forEach(function (b) {
      b.addEventListener("click", function () { delProject(Number(b.getAttribute("data-del"))); });
    });
  }

  function fillCats() {
    var sel = $("#pCat");
    sel.innerHTML = "";
    content.categories.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.id; o.textContent = c.title;
      sel.appendChild(o);
    });
  }

  function showProjectForm(show) {
    $("#projectForm").classList.toggle("hidden", !show);
  }

  function editProject(i) {
    var p = i >= 0 ? content.projects[i] : { title: "", category: content.categories[0] ? content.categories[0].id : "", cover: "" };
    $("#pFormTitle").textContent = i >= 0 ? "تعديل مشروع" : "مشروع جديد";
    $("#pId").value = i;
    $("#pTitle").value = p.title || "";
    $("#pCat").value = p.category || (content.categories[0] || {}).id || "";
    $("#pSummary").value = p.summary || "";
    $("#pDesc").value = p.description || "";
    $("#pClient").value = p.client || "";
    $("#pYear").value = p.year || "";
    $("#pScope").value = p.scope || "";
    $("#pFeatured").checked = !!p.featured;
    $("#pCover").value = "";
    var prev = $("#pCoverPrev");
    if (p.cover) { prev.src = p.cover; prev.classList.remove("hidden"); }
    else { prev.removeAttribute("src"); prev.classList.add("hidden"); }
    $("#pCover")._existing = p.cover || "";
    showProjectForm(true);
    $("#projectForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function saveProject() {
    var i = Number($("#pId").value);
    var title = $("#pTitle").value.trim();
    if (!title) { status("اكتب اسم المشروع الأول.", "err"); return; }
    var coverInput = $("#pCover");
    var file = coverInput.files && coverInput.files[0];

    var proceed = function (coverPath) {
      var obj = {
        id: (i >= 0 && content.projects[i].id) || "p-" + Date.now().toString(36),
        title: title,
        category: $("#pCat").value,
        summary: $("#pSummary").value.trim(),
        description: $("#pDesc").value.trim(),
        client: $("#pClient").value.trim(),
        year: $("#pYear").value.trim(),
        scope: $("#pScope").value.trim(),
        featured: $("#pFeatured").checked,
        cover: coverPath || ""
      };
      if (i >= 0) content.projects[i] = obj;
      else content.projects.unshift(obj);
      status("جارٍ الحفظ…", "info");
      saveContent(i >= 0 ? "تعديل مشروع: " + title : "إضافة مشروع: " + title)
        .then(function () {
          renderProjects();
          showProjectForm(false);
          status("تم الحفظ. التحديث هيظهر على الموقع خلال دقيقة.", "ok");
        })
        .catch(function (e) { status("مشكلة في الحفظ: " + e.message, "err"); });
    };

    if (file) {
      uploadImage(file).then(proceed).catch(function (e) { status("مشكلة في رفع الصورة: " + e.message, "err"); });
    } else {
      proceed(coverInput._existing || "");
    }
  }

  function delProject(i) {
    var p = content.projects[i];
    if (!p) return;
    if (!confirm("تحذف المشروع: " + (p.title || "") + "؟")) return;
    content.projects.splice(i, 1);
    status("جارٍ الحذف…", "info");
    saveContent("حذف مشروع: " + (p.title || ""))
      .then(function () { renderProjects(); status("تم الحذف.", "ok"); })
      .catch(function (e) { status("مشكلة في الحذف: " + e.message, "err"); });
  }

  /* ---------- services ---------- */
  function renderServices() {
    var host = $("#serviceList");
    host.innerHTML = "";
    content.services.forEach(function (s, i) {
      var box = document.createElement("div");
      box.style.cssText = "border:1px solid var(--soft);padding:14px;border-radius:2px;margin-bottom:10px";
      box.innerHTML =
        '<div class="field"><label>اسم الخدمة</label><input data-f="title" type="text"></div>' +
        '<div class="field"><label>الوصف</label><textarea data-f="desc" style="min-height:70px"></textarea></div>' +
        '<div class="row2"><div class="field"><label>السعر (اتركه فاضي لو غير محدد)</label><input data-f="price" type="text" placeholder="مثال: يبدأ من 1500 جنيه"></div>' +
        '<div class="field"><label>ملاحظة صغيرة تحت السعر</label><input data-f="note" type="text" placeholder="اختياري"></div></div>' +
        '<button class="btn btn-sm btn-danger" data-del-svc="' + i + '" type="button">حذف الخدمة</button>';
      $('[data-f="title"]', box).value = s.title || "";
      $('[data-f="desc"]', box).value = s.desc || "";
      $('[data-f="price"]', box).value = s.price || "";
      $('[data-f="note"]', box).value = s.note || "";
      box._index = i;
      host.appendChild(box);
    });
    $$("[data-del-svc]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        var i = Number(b.getAttribute("data-del-svc"));
        if (!confirm("تحذف الخدمة: " + (content.services[i].title || "") + "؟")) return;
        content.services.splice(i, 1);
        renderServices();
        status("اتحذفت من القائمة — اضغط \"حفظ الخدمات\" لتأكيد الحفظ على الموقع.", "info");
      });
    });
  }

  function collectServices() {
    $$("#serviceList > div").forEach(function (box) {
      var i = box._index;
      if (content.services[i]) {
        content.services[i].title = $('[data-f="title"]', box).value.trim();
        content.services[i].desc = $('[data-f="desc"]', box).value.trim();
        content.services[i].price = $('[data-f="price"]', box).value.trim();
        content.services[i].note = $('[data-f="note"]', box).value.trim();
      }
    });
  }

  /* ---------- site ---------- */
  function fillSite() {
    var s = content.site || {};
    $("#sWhats").value = s.whatsapp || "";
    $("#sWaMsg").value = s.waMessage || "";
    $("#sForm").checked = s.formEnabled === true;
    $("#sFormKey").value = s.formKey || "";
    var bp = $("#sBannerPrev");
    if (s.banner) { bp.src = s.banner; bp.classList.remove("hidden"); }
    $("#sBanner")._existing = s.banner || "";
    var prev = $("#sLogoPrev");
    if (s.logo) { prev.src = s.logo; prev.classList.remove("hidden"); }
    else { prev.removeAttribute("src"); prev.classList.add("hidden"); }
    $("#sLogo")._existing = s.logo || "";
  }

  /* ---------- tabs ---------- */
  function initTabs() {
    $$(".tab").forEach(function (t) {
      t.addEventListener("click", function () {
        $$(".tab").forEach(function (x) { x.setAttribute("aria-selected", "false"); });
        t.setAttribute("aria-selected", "true");
        var id = t.getAttribute("data-tab");
        $$("[data-panel]").forEach(function (p) {
          p.classList.toggle("hidden", p.getAttribute("data-panel") !== id);
        });
      });
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    $("#logoutBtn").classList.remove("hidden");
    initTabs();
    $("#addProject").addEventListener("click", function () { editProject(-1); });
    $("#cancelProject").addEventListener("click", function () { showProjectForm(false); });
    $("#saveProject").addEventListener("click", saveProject);
    $("#pCover").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var prev = $("#pCoverPrev");
      prev.src = URL.createObjectURL(f);
      prev.classList.remove("hidden");
    });
    $("#saveServices").addEventListener("click", function () {
      collectServices();
      status("جارٍ الحفظ…", "info");
      saveContent("تحديث الخدمات والأسعار")
        .then(function () { status("تم حفظ الخدمات. هتظهر على الموقع خلال دقيقة.", "ok"); })
        .catch(function (e) { status("مشكلة في الحفظ: " + e.message, "err"); });
    });
    $("#addService").addEventListener("click", function () {
      collectServices();
      content.services.push({ id: "s-" + Date.now().toString(36), title: "", desc: "", price: "", note: "" });
      renderServices();
    });
    $("#saveSite").addEventListener("click", function () {
      var logoInput = $("#sLogo");
      var file = logoInput.files && logoInput.files[0];
      var bannerInput = $("#sBanner");
      var bannerFile = bannerInput.files && bannerInput.files[0];
      var apply = function (logoPath, bannerPath) {
        content.site.banner = bannerPath || (bannerInput._existing || "");
        content.site.whatsapp = $("#sWhats").value.replace(/\D/g, "");
        content.site.waMessage = $("#sWaMsg").value.trim();
        content.site.formEnabled = $("#sForm").checked;
        content.site.formKey = $("#sFormKey").value.trim();
        content.site.logo = logoPath || "";
        status("جارٍ الحفظ…", "info");
        saveContent("تحديث بيانات الموقع")
          .then(function () { status("تم الحفظ. التحديث بيظهر على الموقع خلال دقيقة.", "ok"); })
          .catch(function (e) { status("مشكلة في الحفظ: " + e.message, "err"); });
      };
      var logoP = file ? uploadBrandFile(file) : Promise.resolve(logoInput._existing || "");
      var bannerP = bannerFile ? uploadBanner(bannerFile) : Promise.resolve(bannerInput._existing || "");
      Promise.all([logoP, bannerP]).then(function (r) { apply(r[0], r[1]); })
        .catch(function (e) { status("مشكلة في الرفع: " + e.message, "err"); });
    });
    $("#sBanner").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var prev = $("#sBannerPrev");
      prev.src = URL.createObjectURL(f);
      prev.classList.remove("hidden");
    });
    $("#sLogo").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var prev = $("#sLogoPrev");
      prev.src = URL.createObjectURL(f);
      prev.classList.remove("hidden");
    });
    $("#logoutBtn").addEventListener("click", function () {
      localStorage.removeItem(KEY);
      location.reload();
    });

    fillCats();
    renderProjects();
    renderServices();
    fillSite();
    showProjectForm(false);
  }

  function start() {
    $("#gate").classList.add("hidden");
    $("#app").classList.remove("hidden");
    status("جارٍ تحميل المحتوى…", "info");
    loadContent().then(function () {
      status("تم تحميل المحتوى. أي تعديل بتحفظه بيظهر على الموقع خلال دقيقة.", "ok");
      boot();
    }).catch(function (e) {
      if (e.status === 401 || e.status === 403) {
        localStorage.removeItem(KEY);
        status("المفتاح مش صالح. اعمله خروج وادخل بمفتاح جديد.", "err");
      } else {
        status("مش قادر أحمّل المحتوى: " + e.message, "err");
      }
    });
  }

  function tryLogin(t) {
    token = t;
    gateStatus("بنتحقق من المفتاح…", "info");
    api("/repos/" + OWNER + "/" + REPO).then(function () {
      localStorage.setItem(KEY, t);
      start();
    }).catch(function (e) {
      gateStatus(e.status === 401 ? "المفتاح غلط أو منتهي." : ("مشكلة: " + e.message), "err");
    });
  }

  if (token) start();
  $("#loginBtn").addEventListener("click", function () {
    var t = $("#tokenInput").value.trim();
    if (!t) { gateStatus("الصق المفتاح الأول.", "err"); return; }
    tryLogin(t);
  });
  $("#tokenInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") $("#loginBtn").click();
  });
})();
