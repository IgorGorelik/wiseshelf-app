// Wiseshelf site: small helpers. Every page reads well without it.
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, rtl = root.dir === 'rtl';
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  if (new URLSearchParams(location.search).get('app')) root.classList.add('app');

  // Another language of the page, if the reader's system asks for it: offered, never forced.
  const bar = $('.suggest');
  if (bar && !keep('lang')) {
    const have = Object.fromEntries($$('#langs a').map(a => [a.lang, a]));
    const pick = (navigator.languages || []).map(l => l === 'iw' ? 'he' : /^pt/.test(l) ? 'pt-BR' : l.slice(0, 2)).find(l => have[l]);
    if (pick && pick !== root.lang) {
      const a = $('a', bar);
      a.href = have[pick].href; a.lang = pick; a.textContent = have[pick].dataset.say;
      a.onclick = () => keep('lang', pick);
      $('button', bar).onclick = () => { keep('lang', root.lang); bar.hidden = true; };
      bar.hidden = false;
    }
  }
  $$('#langs a').forEach(a => a.addEventListener('click', () => { keep('lang', a.lang); if (location.hash) a.hash = location.hash; }));

  // A line of the menu that leads down this very page: the menu gets out of the way.
  $$('#menu a[href^="#"]').forEach(a => a.addEventListener('click', () => $('#menu').hidePopover()));

  // The live page: swipe or tap to turn, slide along the edge for brightness.
  const page = $('.page');
  if (page) {
    const text = $('.text', page), flow = $('.flow', page), edge = $('.edge', page), count = $('.count', page), keys = $('.knobs');
    let n = 0, total = 1, size = 1, lum = 1;
    const width = () => flow.clientWidth, step = () => width() + 40, dir = rtl ? 1 : -1;
    const show = (shift = 0) => { text.style.translate = `${dir * n * step() + shift}px 0`; count.textContent = `${n + 1} / ${total}`; };
    const measure = () => { text.style.setProperty('--w', width() + 'px'); total = Math.max(1, Math.round((text.scrollWidth + 40) / step())); n = Math.min(n, total - 1); show(); };
    const turn = d => { n = Math.max(0, Math.min(total - 1, n + d)); show(); };
    const light = v => { lum = Math.max(.25, Math.min(1, v)); $('.shade', page).style.opacity = 1 - lum; edge.style.setProperty('--lum', (lum - .25) / .75); edge.setAttribute('aria-valuenow', Math.round(lum * 100)); };
    let from = null;
    page.addEventListener('pointerdown', e => {
      if (e.button) return;
      from = { x: e.clientX, y: e.clientY, lum, edge: e.target === edge };
      if (from.edge) edge.setPointerCapture(e.pointerId);
    });
    page.addEventListener('pointermove', e => {
      if (!from) return;
      if (from.edge) return light(from.lum + (from.y - e.clientY) / 300);
      const dx = e.clientX - from.x;
      if (!from.go && Math.abs(dx) > 6) { from.go = true; text.classList.add('drag'); page.setPointerCapture(e.pointerId); }
      const out = (dx * dir > 0 ? n === total - 1 : n === 0);
      if (from.go) show(out ? dx / 4 : dx);
    });
    const up = e => {
      if (!from) return;
      const f = from, dx = e.clientX - f.x; from = null; text.classList.remove('drag');
      if (f.edge) return;
      if (e.type === 'pointercancel') return show();
      if (f.go) return turn(Math.abs(dx) > 40 ? (dx * dir > 0 ? 1 : -1) : 0);
      const at = (e.clientX - page.getBoundingClientRect().left) / page.clientWidth;
      turn((rtl ? at < .5 : at > .5) ? 1 : -1);
    };
    page.addEventListener('pointerup', up); page.addEventListener('pointercancel', up);
    edge.addEventListener('keydown', e => { const d = { ArrowUp: .1, ArrowDown: -.1 }[e.key]; if (d) { e.preventDefault(); light(lum + d); } });
    keys.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) { page.dataset.t = b.dataset.t; $$('[data-t]', keys).forEach(x => x.setAttribute('aria-pressed', x === b)); }
      if (b.dataset.f) { page.style.setProperty('--rf', b.dataset.f); $$('[data-f]', keys).forEach(x => x.setAttribute('aria-pressed', x === b)); document.fonts.ready.then(measure); }
      if (b.dataset.s) { size = Math.max(.8, Math.min(1.7, size + +b.dataset.s)); page.style.setProperty('--rs', size); measure(); }
      if (b.dataset.go) turn(+b.dataset.go);
    });
    new ResizeObserver(measure).observe(flow); document.fonts.ready.then(measure); document.fonts.addEventListener('loadingdone', measure);
  }

  // The guide: a shelf of chapters, then one at a time; which device; search down to the point.
  const chaps = $$('.chap');
  if (chaps.length) {
    const all = ['iphone', 'ipad', 'mac', 'tv'], ua = navigator.userAgent, later = 'onbeforematch' in root;
    const fits = (x, d = root.dataset.dev) => { for (let y = x.closest('[data-devs]'); y; y = y.parentElement.closest('[data-devs]')) if (!y.dataset.devs.split(' ').includes(d)) return false; return true; };
    const tidy = s => s.replace(/\s+/g, ' ').trim(), title = c => $('h2', c).textContent, toc = $$('.toc a'), boxes = $$('.gd input[type=search]');
    const mark = h => { try { history.replaceState(null, '', location.pathname + location.search + h); } catch {} };
    let now = null;
    const open = c => {
      now = c; root.classList.toggle('open', !!c);
      chaps.forEach(x => { x.classList.toggle('on', x === c); });
      if (later) { chaps.forEach(x => x === c ? x.removeAttribute('hidden') : x.setAttribute('hidden', 'until-found')); }
      toc.forEach(a => c && a.hash.slice(1) === c.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      if (!c) return;
      const mine = chaps.filter(x => fits(x)), i = mine.indexOf(c);
      [['.back', mine[i - 1]], ['.next', mine[i + 1]]].forEach(([s, x]) => { const a = $('.turn ' + s); a.hidden = !x; if (x) { a.href = '#' + x.id; a.textContent = title(x); } });
      const on = toc.find(a => a.hasAttribute('aria-current')), side = $('.side');
      if (on && side.scrollHeight > side.clientHeight) side.scrollTop = on.offsetTop - side.clientHeight / 3;
    };
    const set = (d, save) => {
      root.dataset.dev = d; $$('.devs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.dev === d)); if (save) keep('dev', d);
      if (now) open(fits(now) ? now : chaps.find(c => c.dataset.name === now.dataset.name && fits(c)) || null);
      if (now === null && save && location.hash) mark('');
    };
    // From the app: guide.html?app=1&lang=ru#audiobooks. The same name may stand above a heading of each device.
    const go = () => {
      const name = decodeURIComponent(location.hash.slice(1));
      clear();
      if (!/^[a-z0-9-]+$/.test(name) || all.includes(name)) { if (name) set(name); open(null); return scrollTo({ top: 0, behavior: 'instant' }); }
      const exact = document.getElementById(name), named = $$(`[data-name="${name}"]`);
      let x = named.find(n => fits(n)) || (exact?.closest('.chap') && exact) || named[0];
      if (!x) return open(null);
      if (!fits(x)) set(all.find(d => fits(x, d)) || 'iphone');
      open(x.closest('.chap'));
      x === now ? scrollTo({ top: 0, behavior: 'instant' }) : x.scrollIntoView({ block: x.tagName === 'LI' ? 'center' : 'start', behavior: 'instant' });
    };
    // Search: every point of the guide, this device's first, then what only another device has.
    const points = [];
    chaps.forEach(c => $$('.words :is(li[id], p), h3', c).forEach(x => {
      if (x.parentElement.closest('li')) return;
      const part = x.closest('section'), h = x.matches('h3') ? x : $('h4', x), at = x.id || part?.querySelector('h3').id || c.id;
      const full = tidy(x.textContent), head = h ? tidy(h.textContent) : '';
      points.push({ x, at, head, body: h ? tidy(full.slice(full.indexOf(head) + head.length)) : full, where: title(c) + (part && !x.matches('h3') ? ' › ' + $('h3', part).textContent : ''), low: (full + ' ' + title(c) + ' ' + (part ? $('h3', part).textContent : '')).toLocaleLowerCase(root.lang) });
    }));
    const found = $('.found'), list = $('ol', found), none = $('.none', found);
    let at = -1;
    const clear = () => { root.classList.remove('seek'); found.hidden = true; boxes.forEach(b => b.value = ''); };
    const lit = (s, words) => {
      const f = document.createDocumentFragment(), low = s.toLocaleLowerCase(root.lang); let i = 0;
      while (i < s.length) {
        let best = -1, len = 0;
        for (const w of words) { const k = low.indexOf(w, i); if (k >= 0 && (best < 0 || k < best || (k === best && w.length > len))) { best = k; len = w.length; } }
        if (best < 0) break;
        const m = document.createElement('mark'); m.textContent = s.slice(best, best + len); f.append(s.slice(i, best), m); i = best + len;
      }
      f.append(s.slice(i)); return f;
    };
    const seek = text => {
      // The ending of a longer word is left open: «размер шрифта» also finds «шрифт, его размер».
      const whole = text.toLocaleLowerCase(root.lang).split(/\s+/).filter(Boolean), words = whole.map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w); at = -1;
      boxes.forEach(b => { if (b.value !== text) b.value = text; });
      root.classList.toggle('seek', words.length > 0); found.hidden = !words.length;
      if (!words.length) return;
      const seen = new Set(), rate = p => { const h = p.head.toLocaleLowerCase(root.lang); return (fits(p.x) ? 0 : 10) + (whole.every(w => p.low.includes(w)) ? 0 : 4) + (h.startsWith(words[0]) ? 0 : words.every(w => h.includes(w)) ? 1 : words.some(w => h.includes(w)) ? 2 : 3); };
      const hits = points.filter(p => words.every(w => p.low.includes(w))).map(p => [rate(p), p]).sort((a, b) => a[0] - b[0]).filter(([, p]) => { const k = p.head + p.body; return seen.has(k) ? false : seen.add(k); }).slice(0, 40);
      list.replaceChildren(...hits.map(([r, p]) => {
        const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('small'), b = document.createElement('b'), t = document.createElement('p');
        a.href = '#' + p.at; s.textContent = p.where + (r >= 10 ? ' · ' + all.filter(d => fits(p.x, d)).map(d => $(`.devs [data-dev=${d}]`).textContent).join(', ') : '');
        a.append(s); if (p.head) { b.append(lit(p.head, words)); a.append(b); }
        const low = p.body.toLocaleLowerCase(root.lang), k = Math.min(...words.map(w => low.indexOf(w)).filter(n => n >= 0), p.body.length ? Infinity : 0) % 1e9 || 0, from = k > 90 ? p.body.lastIndexOf(' ', k - 50) + 1 : 0, cut = p.body.slice(from, from + 190);
        if (cut) { t.append(from ? '… ' : '', lit(cut, words), from + 190 < p.body.length ? '…' : ''); a.append(t); }
        a.onclick = () => { if (a.hash === location.hash) go(); };
        li.append(a); return li;
      }));
      none.hidden = hits.length > 0;
    };
    boxes.forEach(b => {
      b.addEventListener('input', () => seek(b.value));
      b.addEventListener('keydown', e => {
        const as = $$('a', list); if (e.isComposing) return;
        if (e.key === 'Escape') return clear();
        if (e.key === 'Enter') return found.hidden || (as[Math.max(at, 0)]?.click(), b.blur());
        const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d || !as.length) return;
        e.preventDefault(); as[at]?.classList.remove('at'); at = (at + d + as.length) % as.length; as[at].classList.add('at'); as[at].scrollIntoView({ block: 'nearest' });
      });
    });
    addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input, dialog')) { e.preventDefault(); boxes.find(b => b.offsetParent)?.focus(); } });
    chaps.forEach(c => c.addEventListener('beforematch', () => {
      const to = document.getElementById(location.hash.slice(1));
      if (to && c.contains(to)) return;  // a link, not the browser's own search: `go` opens it
      clear(); if (!fits(c)) set(all.find(d => fits(c, d))); open(c); mark('#' + c.id); }));
    document.addEventListener('click', e => { const d = e.target.closest('.devs [data-dev]'); if (d) { const text = boxes[0].value; set(d.dataset.dev, true); if (text) seek(text); } });
    const h = location.hash.slice(1), s = keep('dev');
    set(all.includes(h) ? h : all.includes(s) ? s : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ipad' : /Macintosh/.test(ua) ? 'mac' : 'iphone');
    if (later) root.classList.add('later');
    go(); addEventListener('hashchange', go); addEventListener('load', () => location.hash && go());
    $$('a[href="#"]').forEach(a => a.addEventListener('click', e => { if (a.matches('.up')) { e.preventDefault(); if (location.hash) location.hash = ''; else go(); } }));

    // A screen or a film, large.
    const big = $('dialog.big'), show = x => { big.replaceChildren(x); big.showModal(); };
    big.onclick = e => { if (e.target.tagName !== 'VIDEO') big.close(); }; big.onclose = () => big.replaceChildren();
    $$('.stand .shot img').forEach(i => i.onclick = () => show(i.cloneNode()));
    $$('.watch[data-film]').forEach(a => a.onclick = e => { e.preventDefault(); const v = document.createElement('video'); v.controls = v.playsInline = true; v.poster = a.dataset.poster; v.src = a.dataset.film; show(v); v.play(); });
  }

  // Covers stay clean until a film is asked for.
  $$('.film video').forEach(v => {
    v.controls = false;
    if (!v.getAttribute('src')) return;
    const b = document.createElement('button');
    b.className = 'play'; b.type = 'button'; b.setAttribute('aria-label', $('figcaption span', v.closest('.film')).textContent);
    b.onclick = () => { b.remove(); v.controls = true; v.focus(); v.play(); };
    v.parentElement.append(b);
  });
  // One film at a time.
  document.addEventListener('play', e => $$('video').forEach(v => v !== e.target && v.pause()), true);

  // Motion on the first page: what is pinned follows the scroll (--p goes 0 to 1), the rest rises once into view.
  if (root.classList.contains('move') && $('.tour')) {
    const pins = $$('[data-pin]').map(el => ({ el, hold: $('.hold', el), last: -1 })), hero = $('.shelfhero'), tour = $('.tour'), lit = $('.lit');
    const vols = $$('.vol', tour), dots = $$('.dots a'), words = $$('.along b'), now = $('.now');
    const secs = now ? +now.dataset.of : 0; let step = -1, said = -1;
    const place = () => {
      const p = +hero.style.getPropertyValue('--p') || 0;
      if (p > 0) return;  // measured only while the shelf is at rest
      const hold = $('.hold', hero);
      hero.classList.remove('flat');
      if ($('.wrap', hero).scrollHeight + $('.board', hero).offsetHeight > hold.clientHeight + 2) return void hero.classList.add('flat');  // a small window: no stage
      const trio = $('.trio').getBoundingClientRect(), books = $('.books').getBoundingClientRect();
      hero.style.setProperty('--cx', root.clientWidth / 2 - trio.left - trio.width / 2 + 'px');
      hero.style.setProperty('--off', (rtl ? root.clientWidth - books.left + 60 : -books.right - 60) + 'px');
      hero.style.setProperty('--lean', rtl ? 1 : -1);
      hero.style.setProperty('--z', Math.max(1, Math.min((hold.clientHeight - 54) / trio.height, (root.clientWidth - 48) / trio.width)));
    };
    const follow = () => {
      for (const pin of pins) {
        const r = pin.el.getBoundingClientRect(), run = r.height - pin.hold.offsetHeight;
        const p = run > 40 ? Math.max(0, Math.min(1, (64 - r.top) / run)) : 1;
        if (p === pin.last) continue;
        pin.last = p;
        if (pin.el !== tour) pin.el.style.setProperty('--p', pin.el === hero && run <= 40 ? 0 : p.toFixed(4));
        if (pin.el === tour) {
          const at = run > 40 ? Math.min(vols.length - 1, Math.floor(p * vols.length)) : 0;
          if (at === step) continue;
          step = at;
          vols.forEach((v, i) => { v.classList.toggle('was', i < at); v.classList.toggle('on', i === at); v.classList.toggle('next', i > at); });
          dots.forEach((d, i) => i === at ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
        }
        if (pin.el === lit) {
          const q = Math.min(1, p / .88), n = Math.round(q * words.length), s = Math.round(q * secs);
          if (n !== said) { said = n; words.forEach((w, i) => { w.classList.toggle('on', i < n); w.classList.toggle('now', i === n - 1 && q < 1); }); }
          now.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        }
      }
    };
    let asked = 0;
    const ask = () => { asked ||= requestAnimationFrame(() => { asked = 0; follow(); }); };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { place(); pins.forEach(p => p.last = -1); ask(); });
    place(); follow();
    document.fonts.ready.then(place);

    // A volume of the tour has no place of its own on the page: go to its step.
    const go = (name, how) => {
      const i = vols.findIndex(v => v.id === name), r = tour.getBoundingClientRect(), run = r.height - $('.hold', tour).offsetHeight;
      if (i < 0 || getComputedStyle(vols[i]).position !== 'absolute') return false;
      scrollTo({ top: scrollY + r.top - 64 + run * (i + .5) / vols.length, behavior: how });
      return true;
    };
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (a && go(a.hash.slice(1), 'smooth')) { e.preventDefault(); try { history.replaceState(null, '', a.hash); } catch {} }
    });
    if (location.hash) addEventListener('load', () => go(location.hash.slice(1), 'instant'));

    // The next scenes' pictures are ready before they are shown.
    const near = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { near.disconnect(); $$('img', tour).forEach(i => i.loading = 'eager'); } }, { rootMargin: '1500px' });
    near.observe(tour);
  }
  if (root.classList.contains('move')) {
    const seen = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); seen.unobserve(x.target); } }), { rootMargin: '0px 0px -9% 0px' });
    $$('.vol:not(.tour .vol) .say > *, .plain h2, .devs2 figure, .steps li, .more div, .faq details, .privacy p, .end .wrap > *, .issue .cover, .cover .screen, .also li').forEach(x => {
      if (x.getBoundingClientRect().top < innerHeight) return;
      const mates = [...x.parentElement.children];
      x.style.setProperty('--d', Math.min(4, mates.indexOf(x) % 5)); x.classList.add('rv'); seen.observe(x);
    });

    if (!$('.tour') && location.hash) addEventListener('load', () => { const x = document.getElementById(location.hash.slice(1)); if (x) x.scrollIntoView({ behavior: 'instant' }); });

    // What's new: the volume leaves the shelf, then its page comes.
    $$('.newsshelf .spine').forEach(b => b.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); b.classList.add('out');
      setTimeout(() => { $(b.hash).scrollIntoView(); try { history.replaceState(null, '', b.hash); } catch {} setTimeout(() => b.classList.remove('out'), 600); }, 280);
    }));

    // The live page shows that it turns: a small pull, once, if nobody has touched it.
    const live = $('.page'), leaf = $('.text');
    if (live) {
      let used = false; $('.reader').addEventListener('pointerdown', () => used = true, { once: true });
      const hint = new IntersectionObserver(es => {
        if (!es.some(x => x.isIntersecting)) return;
        hint.disconnect();
        setTimeout(() => { if (!used) leaf.animate([{ transform: 'none' }, { transform: `translateX(${rtl ? 84 : -84}px)`, offset: .45 }, { transform: 'none' }], { duration: 1300, easing: 'cubic-bezier(.4, 0, .2, 1)' }); }, 700);
      }, { threshold: .7 });
      hint.observe(live);
    }
  }

  // The holidays of the reader's language and country, from FestiveKit; nothing at all on an ordinary day.
  if (window.Festive && $('.shelfhero .hold')) {
    const q = new URLSearchParams(location.search);  // ?holiday=hanukkah to look at one
    const fest = Festive.start({ hero: $('.shelfhero .hold'), caps: '.spine', standing: '.books .guest', words: 'h1, .pitch p', dark: true, page: 'main > :not(.shelfhero) > :is(.wrap, .hold, .apprail), footer > .wrap', holiday: q.get('holiday') || undefined });
    if (fest.holiday) {
      $('.reader')?.addEventListener('pointerdown', e => e.stopPropagation());  // a tap there turns the page, no snowball
      const keys = [$('.top .ghost'), null].map(before => {
        const b = document.createElement('button');
        b.className = 'ghost fest'; b.type = 'button'; b.setAttribute('role', 'switch'); b.append(fest.label, document.createElement('i'));
        before ? before.before(b) : $('#menu').append(b);
        return b;
      });
      const show = () => keys.forEach(b => b.setAttribute('aria-checked', fest.on));
      keys.forEach(b => b.onclick = () => { fest.toggle(); show(); });
      show();
    }
  }
}
