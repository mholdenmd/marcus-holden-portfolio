// Project pages: each image shows first as a pencil sketch on the blueprint, then a gold line wipes across to the finished work.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('sk-on');
  // Arriving from a print pulled off the home wall: a fresh sheet gets laid down first, then the page fades on
  const lay = sessionStorage.getItem('skLay');
  sessionStorage.removeItem('skLay');
  if (lay) document.documentElement.classList.add('sk-lay');
  const SKIP = 'nav img, footer img, [id=lightbox-img], .scroll-frame img';
  const WIPE = 900, HOLD = 700;

  document.addEventListener('DOMContentLoaded', () => {
    document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="edges" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true"/><feComponentTransfer><feFuncR type="linear" slope="3"/><feFuncG type="linear" slope="3.4"/><feFuncB type="linear" slope="4"/></feComponentTransfer></filter></svg>');
    const imgs = [...document.querySelectorAll('img')].filter(i => !i.matches(SKIP));

    const laid = !lay ? Promise.resolve() : new Promise(done => {
      const sheet = document.createElement('div');
      sheet.className = 'sk-new sk-paper';
      document.body.append(sheet);
      sheet.animate([
        { transform: 'translate(4%, -112%) rotate(-6deg)' },
        { transform: 'none' }
      ], { duration: 800, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'forwards' }).finished.then(() => {
        document.documentElement.classList.remove('sk-lay');
        sheet.remove(); // same blueprint as the page under it, so nothing jumps
        const parts = [...document.body.children].filter(n => !n.matches('script, svg[aria-hidden], .sk-ghost, .sk-edge'));
        parts.forEach((n, i) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: Math.min(i, 3) * 120, easing: 'ease-out', fill: 'backwards' }));
        setTimeout(done, 450);
      });
    });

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
    laid.then(() => imgs.forEach(i => io.observe(i)));
    // Never leave an image hidden if something goes wrong
    addEventListener('error', () => imgs.forEach(i => i.classList.add('sk-done')), true);

    // Going home: this page crumples into a ball and gets tossed, and the home page was under it all along
    let home, going = false;
    const preload = () => {
      if (home) return;
      home = document.createElement('iframe');
      Object.assign(home, { className: 'sk-home', src: 'index.html?still', tabIndex: -1, title: '' });
      home.setAttribute('aria-hidden', 'true');
      home.ready = new Promise(r => home.addEventListener('load', r, { once: true }));
      document.body.append(home);
    };
    addEventListener('load', () => setTimeout(preload, 1500));
    document.addEventListener('pointerover', e => { if (e.target.closest('a[href^="index.html"]')) preload(); });

    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="index.html"]');
      if (!a || going || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      crumple(a.getAttribute('href'));
    });

    async function crumple(href) {
      going = true;
      preload();
      await Promise.race([home.ready, new Promise(r => setTimeout(r, 1500))]);
      try { // line the hidden home page up with where the link lands
        const id = href.split('#')[1], t = id && home.contentDocument.getElementById(id);
        t ? t.scrollIntoView({ behavior: 'instant' }) : home.contentWindow.scrollTo({ top: 0, behavior: 'instant' });
      } catch (_) {}

      const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.16;
      const ball = document.createElement('div'), sheet = document.createElement('div'), copy = document.createElement('div');
      ball.className = 'sk-ball';
      sheet.className = 'sk-sheet sk-paper';
      sheet.style.backgroundPosition = `0 ${-scrollY}px`;
      copy.className = 'sk-copy';
      copy.style.top = -scrollY + 'px';
      [...document.body.children].forEach(n => { if (!n.matches('script, svg[aria-hidden], .sk-ghost, .sk-edge, .sk-home')) copy.append(n.cloneNode(true)); });

      // Paper outline: 8 points per edge, corners included. Each point pulls in toward the middle, unevenly, to make the ball.
      const rect = [];
      for (let i = 0; i < 8; i++) rect.push([W * i / 8, 0]);
      for (let i = 0; i < 8; i++) rect.push([W, H * i / 8]);
      for (let i = 0; i < 8; i++) rect.push([W - W * i / 8, H]);
      for (let i = 0; i < 8; i++) rect.push([0, H - H * i / 8]);
      const jit = () => (Math.random() - 0.5) * Math.min(W, H) * 0.08;
      const blob = rect.map(([x, y]) => { const a = Math.atan2(y - cy, x - cx), k = R * (0.65 + Math.random() * 0.5); return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; });
      const half = rect.map(([x, y], i) => [x + (blob[i][0] - x) * 0.6 + jit(), y + (blob[i][1] - y) * 0.6 + jit()]);
      const poly = pts => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;

      // Creases: random fold lines across the sheet. Each one shades one side a little darker or lighter, so the overlaps read as crumpled facets.
      const D = W + H;
      let facets = '';
      for (let i = 0; i < 14; i++) {
        const x = Math.random() * W, y = Math.random() * H, a = Math.random() * Math.PI, dx = Math.cos(a) * D, dy = Math.sin(a) * D;
        const side = [[x - dx, y - dy], [x + dx, y + dy], [x + dx - dy, y + dy + dx], [x - dx - dy, y - dy + dx]].map(p => p.map(n => n.toFixed(0)).join(',')).join(' ');
        const dark = i % 2 === 0;
        facets += `<polygon points="${side}" fill="${dark ? `rgba(0,0,0,${(0.12 + Math.random() * 0.14).toFixed(2)})` : `rgba(255,255,255,${(0.04 + Math.random() * 0.07).toFixed(2)})`}"/>`
          + `<line x1="${(x - dx).toFixed(0)}" y1="${(y - dy).toFixed(0)}" x2="${(x + dx).toFixed(0)}" y2="${(y + dy).toFixed(0)}" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/>`;
      }
      sheet.append(copy);
      sheet.insertAdjacentHTML('beforeend', `<svg class="sk-creases" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${facets}</svg>`);
      ball.append(sheet);
      document.body.append(ball);
      home.style.opacity = 1;

      const s = Math.min(1, 60 / R), spin = Math.random() < 0.5 ? -1 : 1;
      const crush = { duration: 1050, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'forwards' };
      sheet.animate([
        { clipPath: poly(rect), transform: 'none' },
        { clipPath: poly(half), transform: `scale(.86) rotate(${-3 * spin}deg)`, offset: 0.45 },
        { clipPath: poly(blob), transform: `scale(${s}) rotate(${10 * spin}deg)` }
      ], crush);
      sheet.lastChild.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], crush);
      await new Promise(r => setTimeout(r, 1000));
      // Toss: up and over, then down and out the bottom corner
      await ball.animate([
        { transform: 'none', easing: 'cubic-bezier(.2,.6,.4,1)' },
        { transform: `translate(${W * 0.12 * spin}px, ${-H * 0.2}px) rotate(${220 * spin}deg)`, offset: 0.35, easing: 'cubic-bezier(.6,0,.9,.5)' },
        { transform: `translate(${(W * 0.5 + 140) * spin}px, ${H * 0.5 + 140}px) rotate(${560 * spin}deg) scale(.85)` }
      ], { duration: 750, fill: 'forwards' }).finished;
      sessionStorage.setItem('skStill', '1');
      location.href = href;
    }
    // Back button after going home: uncrumple
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      document.querySelectorAll('.sk-ball').forEach(n => n.remove());
      if (home) home.style.opacity = 0;
      going = false;
    });
  });
})();
