/* Pasjonaci Rekrutacji: interactions and motion */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- headline word split ---- */
  document.querySelectorAll('[data-split]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words
      .map((w, i) => `<span class="w" aria-hidden="true"><span style="--w:${i}">${w}</span></span>`)
      .join(' ');
  });

  /* ---- count-up ---- */
  const countUp = (el, delay = 0) => {
    const to = parseFloat(el.dataset.count);
    const from = parseFloat(el.dataset.from || 0);
    if (reduce || Number.isNaN(to) || to === from) { el.textContent = to; return; }
    el.textContent = from;
    const dur = 1100;
    setTimeout(() => {
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
  };

  /* ---- hero entrance ---- */
  const start = () => {
    root.classList.add('is-loaded');
    const card = document.querySelector('.shortlist');
    if (!card) return;
    card.querySelectorAll('.cand [data-count]').forEach((el, i) => countUp(el, 1150 + i * 180));
    card.querySelectorAll('.small [data-count]').forEach((el) => countUp(el, 700));
    setTimeout(() => card.classList.add('is-settled'), reduce ? 0 : 2900);
  };
  if (document.readyState === 'complete') requestAnimationFrame(start);
  else window.addEventListener('load', () => requestAnimationFrame(start));
  // never leave the hero hidden if fonts/images are slow
  setTimeout(() => root.classList.add('is-loaded'), 2500);

  /* ---- scroll reveals with stagger per group ---- */
  const groups = new Map();
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    const parent = el.parentElement;
    const list = groups.get(parent) || [];
    list.push(el);
    groups.set(parent, list);
  });
  groups.forEach((list) => list.forEach((el, i) => el.style.setProperty('--d', `${i * 110}ms`)));

  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        entry.target.querySelectorAll('[data-count]').forEach((c) => countUp(c, 250));
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
  }

  /* ---- sticky header state + active nav link ---- */
  const header = document.querySelector('[data-header]');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const navLinks = [...document.querySelectorAll('.nav a')];
  const sections = [...new Set(navLinks.map((a) => a.getAttribute('href')))]
    .filter((h) => /^#[\w-]+$/.test(h || '')).map((id) => document.querySelector(id)).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        let first = true;
        navLinks.forEach((a) => {
          const on = a.getAttribute('href') === id && first;
          if (on) first = false;
          a.classList.toggle('is-active', on);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---- mobile menu ---- */
  const burger = document.querySelector('[data-burger]');
  const nav = document.querySelector('[data-nav]');
  if (burger && nav) {
    const setOpen = (open) => {
      burger.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
  }

  /* ---- shortlist card: gentle 3D tilt toward the pointer ---- */
  const tilt = document.querySelector('[data-tilt]');
  if (tilt && fine && !reduce) {
    const card = tilt.querySelector('.shortlist__card');
    tilt.addEventListener('pointermove', (e) => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', `${x * 8}deg`);
      card.style.setProperty('--rx', `${-y * 8}deg`);
    });
    tilt.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
    });
  }

  /* ---- headhunting banner: spotlight follows the pointer ---- */
  document.querySelectorAll('[data-spot]').forEach((el) => {
    if (!fine || reduce) return;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---- FAQ: animated open / close ---- */
  document.querySelectorAll('.qa').forEach((d) => {
    const summary = d.querySelector('summary');
    const body = d.querySelector('.qa__a');
    if (!summary || !body || reduce || !body.animate) return;
    summary.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.dataset.busy) return;
      d.dataset.busy = '1';
      if (d.open) {
        const h = body.offsetHeight;
        d.classList.add('is-closing');
        body.animate([{ height: `${h}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' })
          .onfinish = () => { d.open = false; delete d.dataset.busy; };
        d.querySelector('.qa__chev').style.transform = 'rotate(-90deg)';
      } else {
        d.open = true;
        const h = body.offsetHeight;
        body.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' })
          .onfinish = () => { delete d.dataset.busy; };
        d.querySelector('.qa__chev').style.transform = '';
      }
    });
    d.addEventListener('toggle', () => { if (d.open) d.querySelector('.qa__chev').style.transform = ''; });
  });

  /* ---- contact form ---- */
  const form = document.querySelector('[data-form]');
  if (form) {
    const status = form.querySelector('[data-status]');
    const say = (msg, err) => { status.textContent = msg; status.classList.toggle('is-error', !!err); };
    form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-invalid'));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let bad = null;
      form.querySelectorAll('input').forEach((input) => {
        const field = input.closest('.field');
        const ok = input.checkValidity() && (!input.required || input.value.trim());
        field.classList.toggle('is-invalid', !ok);
        if (!ok && !bad) bad = input;
      });
      if (bad) { bad.focus(); say('Uzupełnij imię i nazwisko oraz telefon.', true); return; }

      const data = new FormData(form);
      const endpoint = form.dataset.endpoint;
      const btn = form.querySelector('button[type="submit"]');
      if (endpoint) {
        btn.disabled = true;
        btn.firstElementChild.textContent = 'Wysyłanie…';
        try {
          const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error(res.status);
          form.reset();
          say('Dziękujemy! Oddzwonimy w ciągu jednego dnia roboczego.');
        } catch {
          say('Nie udało się wysłać. Zadzwoń: 663 824 874.', true);
        } finally {
          btn.disabled = false;
          btn.firstElementChild.textContent = 'Wyślij zapytanie';
        }
      } else {
        const lines = [...data.entries()].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
        window.location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent('Zapytanie o rekrutację')}&body=${encodeURIComponent(lines)}`;
        say('Otwieramy Twój program pocztowy z gotową wiadomością.');
      }
    });
  }
})();

/* Cities wall: duplicate each column for a seamless loop, run only while on screen */
(() => {
  const stage = document.querySelector('[data-cities]');
  if (!stage) return;
  stage.querySelectorAll('.cities__col').forEach((col) => {
    [...col.children].forEach((li) => {
      const copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      col.appendChild(copy);
    });
  });
  if (!('IntersectionObserver' in window)) { stage.classList.add('is-playing'); return; }
  new IntersectionObserver(([e]) => stage.classList.toggle('is-playing', e.isIntersecting)).observe(stage);
})();

/* Ghost Type: section headings write themselves, with AI-style ghost completions accepted ahead of the caret */
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // .coffee has its own emoji moment; <br> is kept as a line break while typing
  const heads = [...document.querySelectorAll('h2.h2:not(.coffee)')];
  const flat = (n) => [...n.childNodes].map((c) => (c.nodeName === 'BR' ? '\n' : c.nodeType === 3 ? c.textContent : flat(c))).join('');
  heads.forEach((h) => {
    const text = flat(h);
    h.dataset.ghost = text;
    h.dataset.ghostHtml = h.innerHTML;
    h.setAttribute('aria-label', text.replace(/\s+/g, ' ').trim());
    const inner = document.createElement('span');
    inner.className = 'gt';
    inner.setAttribute('aria-hidden', 'true');
    // one span per character; hidden characters keep their space, so the heading never reflows
    [...text].forEach((c) => {
      const sp = document.createElement(c === '\n' ? 'br' : 'span');
      sp.className = 'gt-c';
      if (c !== '\n') sp.textContent = c;
      inner.appendChild(sp);
    });
    h.textContent = '';
    h.appendChild(inner);
  });

  const run = async (h) => {
    const inner = h.querySelector('.gt');
    const cs = [...inner.children];
    const caret = document.createElement('span');
    caret.className = 'gt-caret';
    const place = (i) => (i >= cs.length ? inner.appendChild(caret) : inner.insertBefore(caret, cs[i]));
    // word tokens, each with its trailing space: [start, end)
    const tokens = [];
    h.dataset.ghost.replace(/\S+\s*/g, (m, off) => { tokens.push([off, off + m.length]); return m; });
    let pos = 0;
    let t = 0;
    place(0);
    h.classList.add('is-typing');
    while (t < tokens.length) {
      // type one word by hand
      const [, end] = tokens[t];
      for (; pos < end; pos++) {
        cs[pos].classList.add('is-typed');
        place(pos + 1);
        await sleep(70 + Math.random() * 60);
      }
      t++;
      if (t >= tokens.length) break;
      // suggest the next one to three words as a faded ghost, then accept it
      const k = Math.min(tokens.length - t, 1 + ((Math.random() * 3) | 0));
      const gEnd = tokens[t + k - 1][1];
      for (let i = pos; i < gEnd; i++) cs[i].classList.add('is-ghost');
      await sleep(650);
      for (let i = pos; i < gEnd; i++) { cs[i].classList.remove('is-ghost'); cs[i].classList.add('is-typed', 'is-accepted'); }
      pos = gEnd;
      t += k;
      place(pos);
      await sleep(280);
    }
    await sleep(1400);
    h.classList.remove('is-typing');
    h.innerHTML = h.dataset.ghostHtml;
    h.removeAttribute('aria-label');
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      setTimeout(() => run(e.target), 250);
    });
  }, { rootMargin: '0px 0px -15% 0px', threshold: 0.6 });
  heads.forEach((h) => io.observe(h));
})();
