// The studio splash plays on each page entry. The menu is mounted behind black.
(() => {
  const splash = document.getElementById('studioIntro');
  const logo = document.getElementById('studioLogo');
  const skip = document.getElementById('studioSkip');
  const fallback = document.getElementById('studioFallback');
  const mark = document.getElementById('studioMark');
  if (!splash || !logo || !skip || !mark) return;
  const reduced = state.settings?.motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) splash.classList.add('studio-reduced');
  const blocked = [...document.body.children].filter(el => el !== splash && !['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName) && !el.inert);
  blocked.forEach(el => { el.inert = true; });
  let leaving = false, started = false, hidden = false, startTimer, finishTimer;
  const hide = () => {
    if (hidden) return;
    hidden = true;
    splash.hidden = true;
    blocked.forEach(el => { el.inert = false; });
    window.removeEventListener('keydown', key, true);
    document.querySelector('#startScreen .startPrimary')?.focus({preventScroll:true});
  };
  const menu = () => {
    if (leaving) return;
    leaving = true;
    clearTimeout(startTimer);
    clearTimeout(finishTimer);
    splash.classList.add('studio-exit');
    splash.addEventListener('animationend', function onMenu(e) {
      if (e.target === splash && e.animationName === 'studioMenu') hide();
    }, {once:true});
    setTimeout(hide, reduced ? 200 : 1900);
  };
  const key = e => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); e.stopImmediatePropagation(); menu();
    } else if (e.key === 'Tab') {
      e.preventDefault(); skip.focus({preventScroll:true});
    }
  };
  const start = () => {
    if (leaving || started) return;
    started = true;
    clearTimeout(startTimer);
    if (!logo.naturalWidth) { logo.hidden = true; fallback.hidden = false; }
    splash.classList.add('studio-playing');
    if (reduced) { mark.style.opacity = '1'; finishTimer = setTimeout(menu, 700); return; }
    mark.addEventListener('animationend', e => { if (e.animationName === 'studioLogo') menu(); }, {once:true});
    finishTimer = setTimeout(menu, 7000);
  };
  skip.addEventListener('click', menu);
  window.addEventListener('keydown', key, true);
  skip.focus({preventScroll:true});
  if (logo.complete) start();
  else {
    logo.addEventListener('load', start, {once:true});
    logo.addEventListener('error', start, {once:true});
    startTimer = setTimeout(start, 1800);
  }
})();
