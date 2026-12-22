(function () {
  "use strict";
  var enquiry = document.querySelector("[data-project-email]");
  function updateEnquiry() {
    if (!enquiry) return;
    var en = document.documentElement.lang === "en";
    var subject = en ? "App development — AutoDex enquiry" : "Разработка приложения — заявка с AutoDex";
    var body = en
      ? "Hello! I would like to discuss an app.\n\nMy idea:\nWho will use it:\nKey features:\nPreferred timeline:\nApproximate budget:\nHow to contact me:\n"
      : "Здравствуйте! Хочу обсудить приложение.\n\nМоя идея:\nКто будет пользоваться:\nОсновные функции:\nЖелаемые сроки:\nПримерный бюджет:\nКак со мной связаться:\n";
    enquiry.href = "mailto:autodex.support@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }
  updateEnquiry();
  var scene = document.querySelector("[data-showcase]");
  if (!scene) return;
  var turntable = scene.querySelector("[data-turntable]");
  var viewport = scene.querySelector("[data-showcase-viewport]");
  var toggle = scene.querySelector("[data-motion-toggle]");
  var choices = Array.from(scene.querySelectorAll("[data-showcase-select]"));
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mobile = window.matchMedia("(max-width: 900px), (pointer: coarse)");
  var angle = 0;
  var paused = reduced.matches;
  var inView = true;
  var frame = 0;
  var lastTime = null;
  var scrolling = false;
  var scrollTimer = 0;
  var paintedAt = 0;
  var transition = null;
  var active = -1;
  var step = 360 / choices.length;
  function indexAtAngle() {
    return ((Math.round(-angle / step) % choices.length) + choices.length) % choices.length;
  }
  function paint(force) {
    // Animate only the container; an inherited custom property restyles every 3D face.
    turntable.style.transform = "rotateY(" + angle + "deg)";
    var index = indexAtAngle();
    if (index === active && !force) return;
    active = index;
    scene.dataset.activeIndex = String(index);
    choices.forEach(function (choice, i) { choice.setAttribute("aria-pressed", String(i === index)); });
    var choice = choices[index];
    scene.querySelector("[data-showcase-name]").textContent = choice.dataset[document.documentElement.lang === "en" ? "nameEn" : "nameRu"];
    scene.querySelector("[data-showcase-link]").href = choice.dataset.href;

  }
  function updateToggle() {
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.disabled = reduced.matches;
    toggle.querySelector(".i18n-ru").textContent = reduced.matches ? "Без анимации" : paused ? "Продолжить" : "Пауза";
    toggle.querySelector(".i18n-en").textContent = reduced.matches ? "Motion off" : paused ? "Resume" : "Pause";
  }
  function canRun() { return !document.hidden && inView && !scrolling && !reduced.matches && (!paused || transition); }
  function schedule() {
    if (canRun()) {
      if (!frame) frame = requestAnimationFrame(tick);
      scene.dataset.running = "true";
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastTime = null;
      paintedAt = 0;
      scene.dataset.running = "false";
    }
  }
  function tick(now) {
    frame = 0;
    if (!canRun()) { schedule(); return; }
    if (mobile.matches && paintedAt && now - paintedAt < 32) { schedule(); return; }
    paintedAt = now;
    var elapsed = lastTime === null ? 0 : Math.min(now - lastTime, 100);
    lastTime = now;
    if (transition) {
      transition.elapsed += elapsed;
      var progress = Math.min(1, transition.elapsed / 650);
      angle = transition.from + (transition.to - transition.from) * (1 - Math.pow(1 - progress, 3));
      if (progress === 1) transition = null;
    } else {
      angle -= elapsed * 0.006; // A full, quiet revolution in one minute.
    }
    paint(false);
    schedule();
  }
  function select(index) {
    paused = true;
    var currentStep = Math.round(-angle / step);
    var currentIndex = ((currentStep % choices.length) + choices.length) % choices.length;
    var delta = index - currentIndex;
    if (delta > choices.length / 2) delta -= choices.length;
    if (delta < -choices.length / 2) delta += choices.length;
    var target = -(currentStep + delta) * step;
    transition = reduced.matches ? null : { from: angle, to: target, elapsed: 0 };
    if (reduced.matches) angle = target;
    updateToggle();
    paint(false);
    schedule();
  }
  toggle.addEventListener("click", function () {
    if (reduced.matches) return;
    paused = !paused;
    if (!paused) transition = null;
    updateToggle();
    schedule();
  });
  choices.forEach(function (choice, index) { choice.addEventListener("click", function () { select(index); }); });
  scene.querySelector("[data-showcase-prev]").addEventListener("click", function () { select((indexAtAngle() + choices.length - 1) % choices.length); });
  scene.querySelector("[data-showcase-next]").addEventListener("click", function () { select((indexAtAngle() + 1) % choices.length); });
  document.querySelectorAll("[data-lang-btn]").forEach(function (button) {
    button.addEventListener("click", function () { updateEnquiry(); paint(true); });
  });
  document.addEventListener("visibilitychange", schedule);
  // Give touch scrolling priority, then resume without changing the user's pause setting.
  window.addEventListener("scroll", function () {
    if (!mobile.matches || !inView) return;
    scrolling = true;
    clearTimeout(scrollTimer);
    schedule();
    scrollTimer = setTimeout(function () { scrolling = false; schedule(); }, 180);
  }, { passive: true });
  reduced.addEventListener("change", function () {
    if (reduced.matches) {
      paused = true;
      if (transition) angle = transition.to;
      transition = null;
      paint(false);
    }
    updateToggle();
    schedule();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      schedule();
    }, { threshold: 0.05 }).observe(viewport);
  }
  var lastWidth = -1;
  function resize() {
    var width = viewport.clientWidth;
    if (width === lastWidth) return;
    lastWidth = width;
    var scale = Math.min(1, width / 700);
    scene.style.setProperty("--stage-scale", String(scale));
    viewport.style.height = (570 * scale + 52) + "px";
  }
  var viewer = document.getElementById("screen-viewer");
  var wasPausedBeforeViewer = false;
  if (viewer) {
    function openScreen(source, name) {
      wasPausedBeforeViewer = paused;
      paused = true;
      transition = null;
      updateToggle();
      schedule();
      viewer.querySelector("[data-fullscreen-image]").src = source;
      viewer.querySelector("[data-fullscreen-image]").alt = name;
      viewer.querySelector("#screen-viewer-title").textContent = name;
      viewer.querySelector("[data-screen-original]").href = source;
      viewer.showModal();
    }
    document.querySelectorAll("[data-screen-open]").forEach(function (item) {
      item.addEventListener("click", function () { openScreen(item.dataset.screenOpen, item.dataset.screenName); });
    });
    scene.querySelector("[data-showcase-enlarge]").addEventListener("click", function () {
      var source = scene.querySelectorAll(".phone-front")[indexAtAngle()];
      openScreen(source.dataset.screenOpen, choices[indexAtAngle()].dataset[document.documentElement.lang === "en" ? "nameEn" : "nameRu"]);
    });
    viewer.querySelector("[data-screen-close]").addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (event) { if (event.target === viewer) viewer.close(); });
    viewer.addEventListener("close", function () {
      paused = wasPausedBeforeViewer || reduced.matches;
      updateToggle();
      schedule();
    });
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(viewport);
  else window.addEventListener("resize", resize);
  resize();
  updateToggle();
  paint(true);
  schedule();
})();
