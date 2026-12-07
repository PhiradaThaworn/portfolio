// Site menu shared by every page: 🏠 portfolio home · 🐺 Agent Office · 📊 Dashboard.
// On the office page it sits inside the existing .topbar; on the dark portfolio pages it floats at the top.
(() => {
  const LINKS = [
    { href: './', icon: '◆', label: 'หน้าหลัก', sub: 'Portfolio' },
    { href: 'https://github.com/PhiradaThaworn', icon: '⌥', label: 'GitHub', sub: 'GitHub' },
  ];
  // ---- portfolio language (home page only): ?lang= > saved choice > th. home.js reads window.PORTFOLIO_LANG
  const LANGS = [['th', 'TH', 'ไทย'], ['en', 'EN', 'English'], ['ja', 'JA', '日本語'], ['zh', '中文', '中文']];
  const NAV_I18N = {
    en: ['Home', 'GitHub'], ja: ['ホーム', 'GitHub'], zh: ['首页', 'GitHub'],
  };
  const isHome = document.body && document.body.classList.contains('home');
  let lang = 'th';
  if (isHome) {
    const ok = (l) => LANGS.some(([k]) => k === l);
    const qs = new URLSearchParams(location.search).get('lang');
    try { lang = ok(qs) ? qs : (ok(localStorage.getItem('portfolio-lang')) ? localStorage.getItem('portfolio-lang') : 'th'); if (ok(qs)) localStorage.setItem('portfolio-lang', qs); } catch { if (ok(qs)) lang = qs; }
    window.PORTFOLIO_LANG = lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    document.documentElement.dataset.lang = lang;
    if (lang === 'ja' || lang === 'zh') {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = `https://fonts.googleapis.com/css2?family=${lang === 'ja' ? 'Noto+Sans+JP' : 'Noto+Sans+SC'}:wght@400;500;700&display=swap`;
      document.head.append(l);
    }
    if (NAV_I18N[lang]) LINKS.forEach((x, i) => { x.label = NAV_I18N[lang][i]; });
  }
  const here = location.pathname.replace(/\/+$/, '').replace(/\.html$/, '').replace(/^\/(home|index)$/, '') || '/';
  const isHere = (h) => (h === '/' ? here === '/' : here === h || (h === '/tools' && here === '/tool'));

  const nav = document.createElement('nav');
  nav.className = 'sitenav';
  nav.setAttribute('aria-label', 'เมนูหลัก');
  nav.innerHTML = LINKS.map((l) => `<a href="${l.href}"${isHere(l.href) ? ' aria-current="page"' : ''} title="${l.sub}">` +
    `<span class="sn-i" aria-hidden="true">${l.icon}</span><span class="sn-l">${l.label}</span></a>`).join('');

  const place = () => {
    const bar = document.querySelector('.topbar');
    if (bar) { nav.classList.add('in-bar'); (bar.querySelector('.brand') || bar.firstChild).after(nav); return; }
    const wrap = document.createElement('header');
    wrap.className = 'siteheader';
    wrap.innerHTML = '<a class="sh-brand" href="./"><span class="sh-mark" aria-hidden="true"></span><span>PORT<b>FOLIO</b></span></a>';
    wrap.append(nav);
    if (isHome) {
      // TH / EN / JA / 中文 — switching reloads so the 3D scene, rail and reveals rebuild with the new text
      const sw = document.createElement('div');
      sw.className = 'langsw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Language');
      sw.innerHTML = LANGS.map(([k, s, full]) => `<button type="button" data-lang="${k}" aria-pressed="${k === lang}" title="${full}" lang="${k}">${s}</button>`).join('');
      sw.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lang]'); if (!b || b.dataset.lang === lang) return;
        try { localStorage.setItem('portfolio-lang', b.dataset.lang); } catch {}
        const u = new URL(location.href); u.searchParams.delete('lang');
        if (b.dataset.lang !== 'th') u.searchParams.set('lang', b.dataset.lang);
        document.body.classList.add('lang-out');
        setTimeout(() => location.replace(u.href), 220);
      });
      const right = document.createElement('div');
      right.className = 'sh-right';
      right.append(nav, sw);
      wrap.append(right);
    }
    document.body.prepend(wrap);
    // glass background once the page is scrolled
    const onScroll = () => wrap.classList.toggle('solid', scrollY > 24);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  };
  if (document.body) place(); else addEventListener('DOMContentLoaded', place);
})();
