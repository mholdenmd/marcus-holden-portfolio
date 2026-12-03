// Project pages: each image shows first as a pencil sketch on the blueprint, then a gold line wipes across to the finished work.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('sk-on');
  const SKIP = 'nav img, footer img, [id=lightbox-img], .scroll-frame img';
  const WIPE = 900, HOLD = 700;

  document.addEventListener('DOMContentLoaded', () => {
    document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="edges" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true"/><feComponentTransfer><feFuncR type="linear" slope="3"/><feFuncG type="linear" slope="3.4"/><feFuncB type="linear" slope="4"/></feComponentTransfer></filter></svg>');
    const imgs = [...document.querySelectorAll('img')].filter(i => !i.matches(SKIP));

    const reveal = img => {
      const r = img.getBoundingClientRect();
      if (!r.width || !r.height) return img.classList.add('sk-done');
      // Crop the sketch to whatever box crops the real image
      let c = { l: r.left, t: r.top, rt: r.right, b: r.bottom };
      for (let el = img.parentElement; el && el !== document.body; el = el.parentElement) {
        if (getComputedStyle(el).overflow === 'visible') continue;
        const a = el.getBoundingClientRect();
        c = { l: Math.max(c.l, a.left), t: Math.max(c.t, a.top), rt: Math.min(c.rt, a.right), b: Math.min(c.b, a.bottom) };
      }
      const cw = c.rt - c.l, ch = c.b - c.t;
      if (cw <= 0 || ch <= 0) return img.classList.add('sk-done');
      const cs = getComputedStyle(img);
      const box = { left: c.l + scrollX + 'px', top: c.t + scrollY + 'px', width: cw + 'px', height: ch + 'px' };
      const ghost = document.createElement('div');
      ghost.className = 'sk-ghost';
      Object.assign(ghost.style, box);
      const line = new Image();
      line.src = img.currentSrc || img.src; line.alt = '';
      Object.assign(line.style, { position: 'absolute', left: r.left - c.l + 'px', top: r.top - c.t + 'px', width: r.width + 'px', height: r.height + 'px', objectFit: cs.objectFit, objectPosition: cs.objectPosition });
      ghost.append(line);
      const edge = document.createElement('span');
      edge.className = 'sk-edge';
      Object.assign(edge.style, { left: box.left, top: box.top, height: box.height, opacity: 0 });
      document.body.append(ghost, edge);
      img.classList.add('sk-done'); // the real image sits under its sketch now
      const opts = { duration: WIPE, delay: HOLD, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
      ghost.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], opts)
        .finished.then(() => { ghost.remove(); edge.remove(); });
      edge.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 1, offset: .95 }, { opacity: 0, transform: `translateX(${cw}px)` }], opts);
    };

    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const img = e.target;
      (img.complete ? Promise.resolve() : new Promise(res => img.addEventListener('load', res, { once: true })))
        .then(() => img.decode ? img.decode().catch(() => {}) : null)
        .then(() => reveal(img));
    }), { threshold: 0.25 });
    imgs.forEach(i => io.observe(i));
    // Never leave an image hidden if something goes wrong
    addEventListener('error', () => imgs.forEach(i => i.classList.add('sk-done')), true);
  });
})();
