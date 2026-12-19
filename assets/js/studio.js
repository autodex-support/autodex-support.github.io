(function () {
  "use strict";
  var scene = document.querySelector("[data-assembly]");
  if (!scene) return;
  var toggle = scene.querySelector("[data-motion-toggle]");
  var replay = scene.querySelector("[data-motion-replay]");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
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
  document.querySelectorAll("[data-lang-btn]").forEach(function (button) {
    button.addEventListener("click", updateEnquiry);
  });
  function setPaused(paused) {
    scene.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.querySelector(".i18n-ru").textContent = paused ? "Продолжить" : "Пауза";
    toggle.querySelector(".i18n-en").textContent = paused ? "Resume" : "Pause";
  }
  toggle.addEventListener("click", function () {
    setPaused(!scene.classList.contains("is-paused"));
  });
  replay.addEventListener("click", function () {
    if (reduced.matches) return;
    setPaused(false);
    // Reset only the decorative scene; keep the controls and keyboard focus.
    scene.classList.add("is-static");
    void scene.offsetWidth;
    scene.classList.remove("is-static");
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) setPaused(true);
  });
  if (reduced.matches) scene.classList.add("is-static");
  reduced.addEventListener("change", function (event) {
    scene.classList.toggle("is-static", event.matches);
    if (event.matches) setPaused(true);
  });
})();
