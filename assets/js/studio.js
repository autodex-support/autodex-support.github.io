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
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mobile = window.matchMedia("(max-width: 900px), (pointer: coarse)");
  var angle = 0, viewerOpen = false, inView = true, frame = 0;
  var lastTime = null, scrolling = false, scrollTimer = 0, paintedAt = 0;
  function paint() {
    // Change only the container, without restyling every 3D face.
    turntable.style.transform = "rotateY(" + angle + "deg)";
  }
  function canRun() { return !document.hidden && inView && !scrolling && !reduced.matches && !viewerOpen; }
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
    angle -= elapsed * 0.006;
    paint();
    schedule();
  }
  document.querySelectorAll("[data-lang-btn]").forEach(function (button) {
    button.addEventListener("click", updateEnquiry);
  });
  document.addEventListener("visibilitychange", schedule);
  // Give touch scrolling priority, then resume the automatic rotation.
  window.addEventListener("scroll", function () {
    if (!mobile.matches || !inView) return;
    scrolling = true;
    clearTimeout(scrollTimer);
    schedule();
    scrollTimer = setTimeout(function () { scrolling = false; schedule(); }, 180);
  }, { passive: true });
  reduced.addEventListener("change", schedule);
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

  if (viewer) {
    function openScreen(source, name) {
      viewerOpen = true;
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
    viewer.querySelector("[data-screen-close]").addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (event) { if (event.target === viewer) viewer.close(); });
    viewer.addEventListener("close", function () {
      viewerOpen = false;
      schedule();
    });
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(viewport);
  else window.addEventListener("resize", resize);
  resize();
  paint();
  schedule();
})();
