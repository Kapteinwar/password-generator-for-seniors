// Microsoft Clarity lietojamības analīzei (ieraksti, siltuma kartes, klikšķi).
// Parole un viss ar to saistītais teksts lapā ir maskēts ar data-clarity-mask, tāpēc uz Clarity tas netiek sūtīts.
(function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
})(window, document, 'clarity', 'script', 'zvznvk96ak');

// Birkas, pēc kurām Clarity var atlasīt ierakstus, piemēram, gaišais pret tumšo režīmu
let lastTags = '';
function clarityTags() {
    const root = document.documentElement;
    const tags = [
        ['rezims', root.dataset.theme === 'light' ? 'gaisais' : 'tumsais'],
        ['valoda', localStorage.getItem('language') === 'en' ? 'en' : 'lv'],
        ['teksta_izmers', root.dataset.textsize || '0'],
    ];
    if (JSON.stringify(tags) === lastTags) return;
    lastTags = JSON.stringify(tags);
    for (const [key, value] of tags) window.clarity('set', key, value);
}
clarityTags();
new MutationObserver(clarityTags).observe(document.documentElement,
    { attributes: true, attributeFilter: ['data-theme', 'data-textsize', 'lang'] });

// Notikumi, lai redzētu, cik bieži lieto katru funkciju
const CLARITY_EVENTS = {
    phrasebtn: 'genereta_fraze',
    checkbtn: 'parbaudita_parole',
    improvebtn: 'uzlabota_parole',
    printBtn: 'drukata_kartite',
    dictateBtn: 'nolasit_pa_burtiem',
    dictAuto: 'nolasit_visu',
    settingsBtn: 'atverti_iestatijumi',
    copybtn: 'kopeta_parole',
    clearbtn: 'notirita_parole',
};
document.addEventListener('click', e => {
    const el = e.target.closest('[id]');
    if (el && CLARITY_EVENTS[el.id]) window.clarity('event', CLARITY_EVENTS[el.id]);
}, true);
