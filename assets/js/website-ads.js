(() => {
  const section = document.querySelector('[data-site-ad]');
  if (!section) return;
  const choice = section.querySelector('[data-ad-choice]');
  const slot = section.querySelector('[data-ad-slot]');
  const status = section.querySelector('[data-ad-status]');
  const accept = section.querySelector('[data-ad-accept]');
  let started = false;

  section.querySelector('[data-ad-decline]').addEventListener('click', () => {
    section.hidden = true;
  });
  accept.addEventListener('click', () => {
    if (started) return;
    started = true;
    accept.disabled = true;
    choice.hidden = true;
    slot.hidden = false;
    status.hidden = false;
    // Load the provider only after this page's explicit advertising choice.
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
  });
})();
