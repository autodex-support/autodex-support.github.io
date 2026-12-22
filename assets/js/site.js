/* AutoDex — язык, меню, фильтр каталога, копирование почты,
   живой расчёт ВУ-45, появление блоков. Без зависимостей. */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  var STORAGE_KEY = "autodex:lang";

  /* ---------- язык ---------- */

  function currentLang() {
    return root.getAttribute("data-lang") === "en" ? "en" : "ru";
  }

  function applyLang(lang) {
    root.setAttribute("data-lang", lang);
    root.setAttribute("lang", lang);
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}

    var title = doc.querySelector('meta[name="title-' + lang + '"]');
    if (title && title.getAttribute("content")) {
      doc.title = title.getAttribute("content");
    }

    doc.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-lang-btn") === lang ? "true" : "false");
    });
  }

  doc.querySelectorAll("[data-lang-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var lang = btn.getAttribute("data-lang-btn");
      if (lang !== currentLang()) applyLang(lang);
    });
  });

  applyLang(currentLang());

  /* ---------- меню ---------- */

  var menuBtn = doc.querySelector(".menu-btn");
  var nav = doc.querySelector(".nav");
  var links = doc.getElementById("menu");

  function closeMenu() {
    if (!nav || !menuBtn) return;
    nav.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }

  if (menuBtn && links) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    links.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest("a")) closeMenu();
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });
  }

  function updateCurrentSection() {
    doc.querySelectorAll('.nav__links a').forEach(function (link) {
      var target = new URL(link.href, location.href);
      if (!target.hash) return;
      if (target.pathname === location.pathname && target.hash === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('hashchange', updateCurrentSection);
  updateCurrentSection();

  /* ---------- шапка на тёмных секциях ---------- */

  var darkSections = doc.querySelectorAll("[data-dark]");

  function updateNav() {
    if (!nav || !darkSections.length) return;
    var probe = (nav.offsetHeight || 64) * 0.55;
    var dark = false;
    darkSections.forEach(function (section) {
      var rect = section.getBoundingClientRect();
      if (rect.top <= probe && rect.bottom >= probe) dark = true;
    });
    nav.classList.toggle("nav--dark", dark && !nav.classList.contains("is-open"));
  }

  if (darkSections.length) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        updateNav();
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateNav);
    updateNav();
  }

  /* ---------- появление блоков ---------- */

  var revealEls = doc.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add("is-in"); });
    }
  }

  /* ---------- фильтр каталога ---------- */

  var filters = doc.querySelectorAll("[data-filter]");
  var cards = doc.querySelectorAll("[data-app-card]");

  if (filters.length && cards.length) {
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var value = btn.getAttribute("data-filter");
        filters.forEach(function (other) {
          other.setAttribute("aria-pressed", other === btn ? "true" : "false");
        });
        var visible = 0;
        cards.forEach(function (card) {
          var stores = (card.getAttribute("data-stores") || "").split(" ");
          var show = value === "all" || stores.indexOf(value) !== -1;
          card.hidden = !show;
          if (show) visible++;
        });
        var empty = doc.getElementById("apps-empty");
        if (empty) empty.hidden = visible !== 0;
      });
    });
  }

  /* ---------- копирование почты ---------- */

  doc.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var done = function () {
        var label = btn.querySelector("[data-copy-label]");
        if (!label) return;
        var old = label.textContent;
        label.textContent = root.getAttribute("data-lang") === "en" ? "Copied" : "Скопировано";
        setTimeout(function () { label.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
        return;
      }
      var area = doc.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      doc.body.appendChild(area);
      area.select();
      try { doc.execCommand("copy"); done(); } catch (e) {}
      doc.body.removeChild(area);
    });
  });

  /* ---------- расчёт ВУ-45: вес × K / 100 ---------- */

  var weight = doc.getElementById("calc-weight");
  var coeff = doc.getElementById("calc-k");

  if (weight && coeff) {
    var weightError = doc.querySelector("[data-calc-error]");
    var coeffError = doc.querySelector("[data-calc-kerror]");
    var resultEls = doc.querySelectorAll("[data-calc-result]");
    var vuEls = doc.querySelectorAll("[data-calc-vu]");
    var weightEls = doc.querySelectorAll("[data-calc-weight]");
    var coeffEls = doc.querySelectorAll("[data-calc-k]");

    var fmt = function (n) {
      try {
        return Number(n).toLocaleString("ru-RU", { maximumFractionDigits: 1 });
      } catch (e) {
        return String(n);
      }
    };

    var updateCalc = function () {
      var w = parseFloat(String(weight.value).replace(",", "."));
      var k = parseFloat(String(coeff.value).replace(",", "."));
      var wOk = isFinite(w) && w > 0;
      var kOk = isFinite(k) && k >= 0;

      if (weightError) weightError.hidden = wOk;
      if (coeffError) coeffError.hidden = kOk;

      weightEls.forEach(function (el) { el.textContent = isFinite(w) ? fmt(w) : "—"; });
      coeffEls.forEach(function (el) { el.textContent = isFinite(k) ? fmt(k) : "—"; });

      if (wOk && kOk) {
        var value = fmt(Math.round(w * k) / 100);
        resultEls.forEach(function (el) { el.textContent = value; });
        vuEls.forEach(function (el) { el.textContent = value; });
      } else {
        resultEls.forEach(function (el) { el.textContent = "—"; });
        vuEls.forEach(function (el) { el.textContent = "—"; });
      }
    };

    weight.addEventListener("input", updateCalc);
    coeff.addEventListener("input", updateCalc);
    updateCalc();
  }

  /* ---------- год в подвале ---------- */

  doc.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
