/* MEGA CODE — site interactions */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.remove("no-js");

  /* ---------- Theme toggle ---------- */
  var KEY = "megacode-theme";
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function setTheme(t, persist) {
    root.setAttribute("data-theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#0B0F17" : "#F8FAFC");
    document.querySelectorAll(".theme-toggle").forEach(function (b) {
      b.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
      b.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
    });
    if (persist) { try { localStorage.setItem(KEY, t); } catch (e) {} }
  }
  setTheme(currentTheme(), false);
  document.querySelectorAll(".theme-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setTheme(currentTheme() === "dark" ? "light" : "dark", true);
    });
  });
  // follow the OS when the visitor hasn't picked a theme
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function (e) {
      var saved = null; try { saved = localStorage.getItem(KEY); } catch (err) {}
      if (!saved) setTheme(e.matches ? "dark" : "light", false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add("in"); }); }

  /* ---------- Hide broken photos (keeps the dark media panel instead of alt text) ---------- */
  document.querySelectorAll(".media img").forEach(function (img) {
    var hide = function () { img.style.visibility = "hidden"; };
    if (img.complete && img.naturalWidth === 0) hide(); else img.addEventListener("error", hide);
  });

  /* ---------- Client logos: show the logo when the file exists, else keep the initials badge ---------- */
  document.querySelectorAll(".client img").forEach(function (img) {
    var card = img.closest(".client");
    if (img.complete && img.naturalWidth > 0) card.classList.add("has-logo");
    else if (img.complete) img.remove();
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Forms: email every submission (FormSubmit) ---------- */
  var FORM_ENDPOINT = "https://formsubmit.co/ajax/raymondzian@gmail.com";
  function clean(t) { return (t || "").replace(/\s+/g, " ").replace(/\(optional\)/i, "").trim(); }
  function textOf(node) {
    var c = node.cloneNode(true);
    c.querySelectorAll(".hint, .material-symbols-outlined, input, select, textarea").forEach(function (x) { x.remove(); });
    return clean(c.textContent);
  }
  function fieldLabel(form, el) {
    if (el.id) { var l = form.querySelector('label[for="' + el.id + '"]'); if (l) return textOf(l); }
    var wrap = el.closest("label");
    if (wrap) { var st = wrap.querySelector("strong"); return st ? clean(st.textContent) : textOf(wrap); }
    return clean(el.getAttribute("aria-label") || el.name || el.placeholder || "Field");
  }
  function groupLabel(el) {
    var fs = el.closest("fieldset"), lg = fs && fs.querySelector("legend");
    if (lg) return textOf(lg);
    return el.name ? el.name.charAt(0).toUpperCase() + el.name.slice(1) : "Options";
  }
  function serialize(form) {
    var data = {}, groups = {};
    [].forEach.call(form.elements, function (el) {
      if (!el.tagName || el.disabled) return;
      var tag = el.tagName.toLowerCase(), type = (el.type || "").toLowerCase();
      if (tag !== "input" && tag !== "select" && tag !== "textarea") return;
      if (tag === "button" || type === "submit" || type === "button" || type === "file" || el.name === "_honey") return;
      if (type === "checkbox" || type === "radio") {
        if (!el.checked) return;
        var key = groupLabel(el);
        (groups[key] = groups[key] || []).push(fieldLabel(form, el));
        return;
      }
      if (type === "hidden" && !el.name) return;
      var v = (el.value || "").trim(); if (!v) return;
      var k = type === "hidden" ? el.name : fieldLabel(form, el);
      if (tag === "select" && el.selectedIndex > -1) v = el.options[el.selectedIndex].text;
      data[k] = v;
    });
    Object.keys(groups).forEach(function (k) { data[k] = groups[k].join(", "); });
    return data;
  }
  function sendForm(form) {
    var name = form.getAttribute("data-form-name") || "Website form";
    var payload = serialize(form);
    payload._subject = "MEGA CODE website: " + name;
    payload._template = "table";
    payload["Form"] = name;
    payload["Page"] = location.href.split("#")[0];
    var hp = form.querySelector('input[name="_honey"]'); payload._honey = hp ? hp.value : "";
    return fetch(FORM_ENDPOINT, {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || String(j.success) === "false") throw new Error(j.message || "Send failed");
        return j;
      });
    });
  }
  window.megacodeSendForm = sendForm;
  // honeypot field on every form (bots fill it, people never see it)
  document.querySelectorAll("form").forEach(function (form) {
    if (form.querySelector('input[name="_honey"]')) return;
    var hp = document.createElement("input");
    hp.type = "text"; hp.name = "_honey"; hp.className = "hp-field"; hp.tabIndex = -1;
    hp.setAttribute("autocomplete", "off"); hp.setAttribute("aria-hidden", "true");
    form.insertBefore(hp, form.firstChild);
  });
  document.querySelectorAll("form[data-success]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.innerHTML : "";
      var err = form.querySelector(".form-error");
      if (err) err.remove();
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      sendForm(form).then(function () {
        var ok = document.getElementById(form.getAttribute("data-success"));
        form.hidden = true;
        if (ok) { ok.classList.add("show"); ok.setAttribute("tabindex", "-1"); ok.focus({ preventScroll: true }); ok.scrollIntoView({ behavior: "smooth", block: "center" }); }
      }).catch(function () {
        var p = document.createElement("p");
        p.className = "form-error"; p.setAttribute("role", "alert");
        p.innerHTML = 'Sorry, your message didn\'t send. Please try again, <a href="https://wa.me/256775563805" target="_blank" rel="noopener noreferrer">WhatsApp us</a> or call <a href="tel:+256775563805">0775 563805</a>.';
        if (btn) btn.insertAdjacentElement("afterend", p); else form.appendChild(p);
      }).then(function () {
        if (btn) { btn.disabled = false; btn.innerHTML = label; }
      });
    });
  });
  document.querySelectorAll("[data-reset-form]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var form = document.getElementById(btn.getAttribute("data-reset-form"));
      var ok = btn.closest(".success-state");
      if (form) { form.reset(); form.hidden = false; }
      if (ok) ok.classList.remove("show");
    });
  });

  /* ---------- Home: scope estimator ---------- */
  var tracks = {
    mvp: { badge: "SPRINT: RAPID MVP", cls: "text-success", text: "Includes product discovery, interactive Figma UI prototypes, CI/CD staging pipelines, and a production release warranty." },
    saas: { badge: "TRACK: FULL-SCALE SAAS", cls: "text-cyan", text: "Includes multi-tenant database partitioning, automated billing gateways, role-based access permissions, and analytics dashboards." },
    enterprise: { badge: "TIER: ENTERPRISE CLUSTER", cls: "text-brand", text: "Bespoke microservices, high-availability load balancers, multi-region compliance, SLA contracts, and team enablement sprints." }
  };
  var est = document.getElementById("project-type");
  if (est) {
    est.addEventListener("change", function () {
      var t = tracks[est.value]; if (!t) return;
      var b = document.getElementById("tier-badge");
      b.textContent = t.badge; b.className = "code-label " + t.cls;
      document.getElementById("estimator-details").textContent = t.text;
    });
  }

  /* ---------- Services: engagement model + scope ---------- */
  var models = {
    dedicated: "A full squad (PM, engineers, QA) embedded in your roadmap — billed monthly, scaled up or down with 30 days' notice.",
    sprint: "Fixed scope, fixed price. We lock requirements in discovery, then deliver in 2-week sprints with a clickable demo at the end of each.",
    retainer: "Ongoing maintenance, monitoring, and enhancements on a monthly block of engineering hours with a 24/7 critical SLA."
  };
  document.querySelectorAll("[data-model]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("[data-model]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      btn.setAttribute("aria-pressed", "true");
      var d = document.getElementById("model-desc"); if (d) d.textContent = models[btn.getAttribute("data-model")];
      var h = document.getElementById("model-input"); if (h) h.value = btn.getAttribute("data-model");
    });
  });
  var scopeBox = document.getElementById("scope-list");
  if (scopeBox) {
    var count = document.getElementById("scope-count");
    var upd = function () {
      var n = scopeBox.querySelectorAll("input:checked").length;
      count.textContent = n + " selected";
    };
    scopeBox.addEventListener("change", upd); upd();
  }

  /* ---------- Why us: readiness calculator ---------- */
  var calc = document.getElementById("readiness");
  if (calc) {
    var out = document.getElementById("readiness-out");
    var run = function () {
      var hrs = 120;
      calc.querySelectorAll("input[data-hours]").forEach(function (i) { if (i.checked) hrs -= parseInt(i.getAttribute("data-hours"), 10); });
      out.textContent = hrs <= 48 ? "< 48 Hours" : hrs <= 72 ? "~ 72 Hours" : hrs <= 96 ? "~ 4 Days" : "~ 5 Days";
    };
    calc.addEventListener("change", run); run();
  }

  /* ---------- Careers: apply buttons prefill role ---------- */
  document.querySelectorAll("[data-role]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      var sel = document.getElementById("role");
      if (!sel) return;
      e.preventDefault();
      sel.value = btn.getAttribute("data-role");
      document.getElementById("apply").scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(function () { var n = document.getElementById("full-name"); if (n) n.focus({ preventScroll: true }); }, 500);
    });
  });

  /* ---------- Services sub-nav active state ---------- */
  var subLinks = document.querySelectorAll(".service-nav a[href^='#']");
  if (subLinks.length && "IntersectionObserver" in window) {
    var map = {};
    subLinks.forEach(function (a) { var s = document.querySelector(a.getAttribute("href")); if (s) map[s.id] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          subLinks.forEach(function (a) { a.classList.remove("active"); });
          var a = map[en.target.id]; if (a) a.classList.add("active");
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(map).forEach(function (id) { so.observe(document.getElementById(id)); });
  }
})();

/* ---------- MegaPOS: industry tabs, plan buttons, demo request (WhatsApp + email) ---------- */
(function () {
  "use strict";
  // industry tabs
  var tabs = [].slice.call(document.querySelectorAll('.mp-tabs [role="tab"]'));
  if (tabs.length) {
    var select = function (t, focus) {
      tabs.forEach(function (b) {
        var on = b === t;
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(b.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t, false); });
      t.addEventListener("keydown", function (e) {
        var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
        if (n === null) return;
        e.preventDefault();
        select(tabs[(n + tabs.length) % tabs.length], true);
      });
    });
    var start = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0] || tabs[0];
    select(start, false);
  }

  var form = document.getElementById("mp-demo-form");
  if (!form) return;
  var WA = "256775563805";
  var planSel = document.getElementById("mp-plan");
  var typeSel = document.getElementById("mp-type");
  function pick(sel, text) {
    if (sel && [].some.call(sel.options, function (o) { return o.text === text; })) sel.value = text;
  }
  function focusName() { setTimeout(function () { var n = document.getElementById("mp-name"); if (n) n.focus({ preventScroll: true }); }, 600); }
  document.querySelectorAll("[data-plan]").forEach(function (a) {
    a.addEventListener("click", function () { pick(planSel, a.getAttribute("data-plan")); focusName(); });
  });
  document.querySelectorAll("[data-industry]").forEach(function (a) {
    a.addEventListener("click", function () { pick(typeSel, a.getAttribute("data-industry")); focusName(); });
  });

  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var lines = [
      "Hello MEGA CODE, I'd like a free MegaPOS demo.",
      "",
      "Name: " + val("mp-name"),
      "Business: " + val("mp-business"),
      "Type: " + val("mp-type"),
      "Branches: " + val("mp-branches")
    ];
    if (val("mp-location")) lines.push("Location: " + val("mp-location"));
    lines.push("Plan of interest: " + val("mp-plan"));
    if (val("mp-msg")) lines.push("Notes: " + val("mp-msg"));
    var url = "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n"));
    var retry = document.getElementById("mp-demo-retry");
    if (retry) retry.href = url;
    window.open(url, "_blank", "noopener");           // open WhatsApp first, while the click still counts
    if (window.megacodeSendForm) window.megacodeSendForm(form).catch(function () {}); // email copy in the background
    var ok = document.getElementById("mp-demo-success");
    form.hidden = true;
    if (ok) { ok.classList.add("show"); ok.setAttribute("tabindex", "-1"); ok.focus({ preventScroll: true }); ok.scrollIntoView({ behavior: "smooth", block: "center" }); }
  });

  var again = document.getElementById("mp-demo-again");
  if (again) again.addEventListener("click", function () {
    form.hidden = false;
    document.getElementById("mp-demo-success").classList.remove("show");
  });
})();

/* ---------- Ad tracking: carry ad tags (utm_*, fbclid, gclid, ttclid) to MegaPOS sign-up links ---------- */
(function () {
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "gbraid", "wbraid", "ttclid"];
  var STORE = "megacode.adtags";
  var tags = {};
  try {
    var q = new URLSearchParams(location.search), found = false;
    KEYS.forEach(function (k) { var v = q.get(k); if (v) { tags[k] = v.slice(0, 200); found = true; } });
    if (found) sessionStorage.setItem(STORE, JSON.stringify(tags));
    else tags = JSON.parse(sessionStorage.getItem(STORE) || "{}");
  } catch (e) { /* storage blocked */ }
  // Visitors without ad tags still say where they came from: the MegaPOS sign-up sees megacodeug.com as the referrer.
  if (!Object.keys(tags).length) return;
  document.querySelectorAll('a[href*="megapos.megacodeug.com"]').forEach(function (a) {
    try {
      var u = new URL(a.href);
      Object.keys(tags).forEach(function (k) { if (!u.searchParams.has(k)) u.searchParams.set(k, tags[k]); });
      a.href = u.toString();
    } catch (e) { /* odd link */ }
  });
})();
