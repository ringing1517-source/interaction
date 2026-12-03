// Glue between one poster page and the series shell (index.html).
// Inside the shell: the pager and PageUp / PageDown / [ ] ask the shell to turn the sheet,
// and the language choice is shared with the other two sheets.
(function () {
  var me = document.currentScript, cur = +(me && me.getAttribute('data-no')) || 1, N = 3;
  var inSeries = false;
  try { inSeries = window.parent !== window; } catch (e) { inSeries = true; }
  var root = document.documentElement;
  if (inSeries) root.classList.add('in-series');

  // the pager markup is the same on every sheet; fill in which one is current
  document.querySelectorAll('.pager [data-go]').forEach(function (b) {
    if (+b.getAttribute('data-go') === cur) b.setAttribute('aria-current', 'page');
  });
  var prev = document.querySelector('.pager [data-step="-1"]'), next = document.querySelector('.pager [data-step="1"]');
  if (prev) prev.disabled = cur === 1;
  if (next) next.disabled = cur === N;

  // The switcher everyone can find: side tabs (wide screens) / bottom bar (phones), and a "next sheet" card after
  // the caption. Built here once so all three sheets get exactly the same object, in their own inks.
  var T = [
    { ko: '안아 주는 글자', zh: '会拥抱的字' },
    { ko: '부서져 쌓이는 말', zh: '碎落成滩的话' },
    { ko: '찢고, 다시 꿰매고', zh: '撕开，再缝上' }
  ];
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function title(n) { return '<span lang="ko">' + esc(T[n - 1].ko) + '</span><span lang="zh">' + esc(T[n - 1].zh) + '</span>'; }
  function no(n) { return '0' + n; }
  if (inSeries) {
    var p = cur - 1, q = cur + 1, nav = document.createElement('nav');
    nav.className = 'sg-nav'; nav.setAttribute('aria-label', '시리즈 이동 · 切换海报');
    nav.innerHTML =
      '<button type="button" class="sg-step sg-prev" data-step="-1"' + (p < 1 ? ' hidden' : '') + ' aria-label="이전 장 · 上一张' + (p >= 1 ? ': No. ' + no(p) : '') + '">' +
        '<span class="sg-arr" aria-hidden="true">←</span><span class="sg-no" aria-hidden="true">' + (p >= 1 ? no(p) : '') + '</span>' +
        '<span class="sg-vt" aria-hidden="true">' + (p >= 1 ? title(p) : '') + '</span>' +
        '<span class="sg-lbl" aria-hidden="true">' + (p >= 1 ? '<small>No. ' + no(p) + '</small>' + title(p) : '') + '</span></button>' +
      '<span class="sg-dots">' + [1, 2, 3].map(function (n) {
        return '<button type="button" data-go="' + n + '" aria-label="No. ' + no(n) + '"' + (n === cur ? ' aria-current="page"' : '') + '></button>';
      }).join('') + '</span>' +
      '<button type="button" class="sg-step sg-next" data-step="1"' + (q > N ? ' hidden' : '') + ' aria-label="다음 장 · 下一张' + (q <= N ? ': No. ' + no(q) : '') + '">' +
        '<span class="sg-arr" aria-hidden="true">→</span><span class="sg-no" aria-hidden="true">' + (q <= N ? no(q) : '') + '</span>' +
        '<span class="sg-vt" aria-hidden="true">' + (q <= N ? title(q) : '') + '</span>' +
        '<span class="sg-lbl" aria-hidden="true">' + (q <= N ? '<small>No. ' + no(q) + '</small>' + title(q) : '') + '</span></button>';
    document.body.appendChild(nav);
    // after the last sheet, the card leads back to the first
    var info = document.querySelector('.info');
    if (info) {
      var t = q <= N ? q : 1, card = document.createElement('button');
      card.type = 'button'; card.className = 'sg-card'; card.setAttribute('data-go', t);
      card.innerHTML = '<span class="sg-k">' + (q <= N ? '<span lang="ko">다음 장</span><span lang="zh">下一张</span>' : '<span lang="ko">처음으로</span><span lang="zh">回到第一张</span>') + '</span>' +
        '<span class="sg-big">' + no(t) + '</span><b>' + title(t) + '</b><span class="sg-arr" aria-hidden="true">' + (q <= N ? '→' : '↺') + '</span>';
      var credit = info.querySelector('.credit');
      if (credit) info.insertBefore(card, credit); else info.appendChild(card);
    }
  }

  // Phone held upright → app layout (see series.css, html.sg-app). The bottom rule (reset / meter / credits)
  // moves into the scrolling text so it is reachable there, and moves back when the screen widens again.
  var mq = window.matchMedia('(max-width: 900px) and (min-height: 521px)');
  var infoEl = document.querySelector('.info'), rb = document.querySelector('.sheet > .rule.bottom');
  var rbHome = rb && rb.parentNode, rbNext = rb && rb.nextSibling;
  function appMode() {
    var on = mq.matches;
    root.classList.toggle('sg-app', on);
    if (!rb || !infoEl) return;
    if (on && rb.parentNode !== infoEl) infoEl.appendChild(rb);
    else if (!on && rb.parentNode === infoEl) rbHome.insertBefore(rb, rbNext);
  }
  appMode();
  if (mq.addEventListener) mq.addEventListener('change', appMode); else if (mq.addListener) mq.addListener(appMode);

  // No selecting, no long-press menu on the poster (CSS user-select covers most browsers; this covers the rest).
  // A touch on the poster also drops any selection left in the text, so its handles can't be dragged along.
  var touchZone = document.querySelector('.dock') || document.querySelector('.stage');
  if (touchZone) {
    var inZone = function (e) { return e.target && e.target.nodeType === 1 ? touchZone.contains(e.target) : touchZone.contains(e.target && e.target.parentNode); };
    document.addEventListener('selectstart', function (e) { if (inZone(e)) e.preventDefault(); });
    document.addEventListener('contextmenu', function (e) { if (inZone(e)) e.preventDefault(); });
    document.addEventListener('dragstart', function (e) { if (inZone(e)) e.preventDefault(); });
    touchZone.addEventListener('pointerdown', function () {
      var s = window.getSelection && window.getSelection();
      if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges();
    }, { passive: true });
  }

  function go(n) { if (!inSeries || n < 1 || n > N || n === cur) return; parent.postMessage({ sg: 'go', to: n }, '*'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pager button, .sg-nav button, .sg-card');
    if (!b) return;
    e.preventDefault();
    if (b.hasAttribute('data-go')) go(+b.getAttribute('data-go'));
    else go(cur + +b.getAttribute('data-step'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || !inSeries) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === 'PageDown' || e.key === ']') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'PageUp' || e.key === '[') { e.preventDefault(); go(cur - 1); }
  });

  function applyLang(l) {
    if (l !== 'zh' && l !== 'ko') return;
    root.setAttribute('data-lang', l);
    root.lang = l === 'zh' ? 'zh-CN' : 'ko';
    ['ko', 'zh'].forEach(function (k) { var b = document.getElementById('lang-' + k); if (b) b.setAttribute('aria-pressed', k === l ? 'true' : 'false'); });
  }
  window.sgApplyLang = applyLang;
  window.sgShareLang = function (l) { if (inSeries) parent.postMessage({ sg: 'lang', lang: l }, '*'); };
  window.addEventListener('storage', function (e) { if (e.key === 'sg-lang' && e.newValue) applyLang(e.newValue); });
  window.addEventListener('message', function (e) {
    if (e.source !== parent) return;
    var d = e.data; if (!d || !d.sg) return;
    if (d.sg === 'lang') applyLang(d.lang);
    else if (d.sg === 'show' || d.sg === 'hide') { window.dispatchEvent(new CustomEvent('sg-' + d.sg)); live.shown = d.sg === 'show'; update(); }
  });

  // One switch every sheet's animation loop listens to: 'sg-run' fires with detail true/false whenever the poster
  // becomes worth drawing or not. It is off while another sheet is showing, while the tab is in the background, and
  // while the poster is scrolled out of view (on a phone the poster sits above the text you scroll through).
  // html.sg-still also pauses every CSS animation on the page.
  var live = { shown: true, visible: !document.hidden, inView: true }, running = true;
  function update() {
    var r = live.shown && live.visible && live.inView;
    if (r === running) return;
    running = r;
    root.classList.toggle('sg-still', !r);
    window.dispatchEvent(new CustomEvent('sg-run', { detail: r }));
  }
  window.sgRunning = function () { return running; };
  document.addEventListener('visibilitychange', function () { live.visible = !document.hidden; update(); });
  var stage = document.querySelector('.stage');
  if (stage && window.IntersectionObserver) {
    new IntersectionObserver(function (es) { live.inView = es[es.length - 1].isIntersecting; update(); }, { rootMargin: '80px 0px' }).observe(stage);
  }
})();
