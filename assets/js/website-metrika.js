/* AutoDex: privacy-minimised Yandex.Metrika website attendance. */
(function () {
    'use strict';
    if (location.protocol !== 'https:' || location.hostname !== 'autodex-support.github.io') return;
    if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
    var id = 115279093;
    var src = 'https://mc.yandex.ru/metrika/tag.js?id=' + id;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    if (!Array.from(document.scripts).some(function (s) { return s.src === src; })) {
        var tag = document.createElement('script');
        tag.async = true;
        tag.src = src;
        document.head.appendChild(tag);
    }
    var referrer = '';
    try {
        if (document.referrer) {
            var ref = new URL(document.referrer);
            referrer = ref.origin + ref.pathname;
        }
    } catch (e) {}
    window.ym(id, 'init', {
        ssr: true,
        clickmap: false,
        webvisor: false,
        trackLinks: false,
        accurateTrackBounce: true,
        ecommerce: false,
        referrer: referrer,
        url: location.origin + location.pathname
    });
})();
