(() => {
  const section = document.querySelector('[data-site-ad]');
  if (!section || section.dataset.adStarted) return;
  section.dataset.adStarted = 'true';
  const status = section.querySelector('[data-ad-status]');
  window.yaContextCb = window.yaContextCb || [];
  window.yaContextCb.push(() => {
    window.Ya.Context.AdvManager.render({
      blockId: 'R-A-20703368-1',
      renderTo: 'yandex_rtb_R-A-20703368-1',
      onRender: () => { status.hidden = true; },
      onError: ({type}) => {
        if (type === 'error') status.hidden = false;
      }
    });
  });
  const script = document.createElement('script');
  script.src = 'https://yandex.ru/ads/system/context.js';
  script.async = true;
  script.onerror = () => { status.hidden = false; };
  document.head.appendChild(script);
})();
