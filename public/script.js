{
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ----------------------------------------
  // Hero name: split into letters, then rise in
  // ----------------------------------------
  root.classList.add('js');
  let i = 0;
  document.querySelectorAll('.name .word').forEach(word => {
    const text = word.textContent;
    word.textContent = '';
    for (const ch of text) {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch;
      span.style.setProperty('--i', i++);
      span.setAttribute('aria-hidden', 'true');
      word.appendChild(span);
    }
  });
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));

  // ----------------------------------------
  // Live local time in Tennessee
  // ----------------------------------------
  const clock = document.getElementById('clock');
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', second: '2-digit',
  });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick();
  setInterval(tick, 1000);

  // ----------------------------------------
  // Scroll progress + nav state
  // ----------------------------------------
  const nav = document.getElementById('nav');
  const bar = document.getElementById('progress');
  let ticking = false;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? window.scrollY / max : 0;
    bar.style.transform = `scaleX(${p})`;
    nav.classList.toggle('scrolled', window.scrollY > 24);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // ----------------------------------------
  // Active section in nav
  // ----------------------------------------
  const links = [...document.querySelectorAll('.nav nav a')];
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(s => sectionObserver.observe(s));

  // ----------------------------------------
  // Count-up numbers in the impact band
  // ----------------------------------------
  const counters = document.querySelectorAll('[data-count]');
  if (!reduceMotion) {
    const countObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        const start = performance.now();
        const dur = 1400;
        const step = now => {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - (1 - t) ** 4;
          el.textContent = Math.max(1, Math.round(eased * target));
          if (t < 1) requestAnimationFrame(step);
        };
        el.textContent = '1';
        requestAnimationFrame(step);
        countObserver.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(el => countObserver.observe(el));
  }

  // ----------------------------------------
  // Pause videos that are off screen
  // ----------------------------------------
  const videoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const v = entry.target;
      if (entry.isIntersecting && !reduceMotion) v.play().catch(() => {});
      else v.pause();
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('video').forEach(v => {
    if (reduceMotion) { v.removeAttribute('autoplay'); v.pause(); }
    videoObserver.observe(v);
  });

  // ----------------------------------------
  // Magnetic buttons
  // ----------------------------------------
  if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.btn, .copy, .links a').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  // ----------------------------------------
  // Copy email
  // ----------------------------------------
  const copyBtn = document.getElementById('copyEmail');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.email);
      copyBtn.textContent = 'Copied';
      copyBtn.classList.add('done');
      setTimeout(() => { copyBtn.textContent = 'Copy'; copyBtn.classList.remove('done'); }, 1800);
    } catch {
      window.location.href = `mailto:${copyBtn.dataset.email}`;
    }
  });
}
