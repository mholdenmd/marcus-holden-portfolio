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
      const done = () => { img.skRevealed = true; img.dispatchEvent(new Event('sk-revealed')); };
      if (!r.width || !r.height) { img.classList.add('sk-done'); return done(); }
      // Crop the sketch to whatever box crops the real image
      let c = { l: r.left, t: r.top, rt: r.right, b: r.bottom };
      for (let el = img.parentElement; el && el !== document.body; el = el.parentElement) {
        if (getComputedStyle(el).overflow === 'visible') continue;
        const a = el.getBoundingClientRect();
        c = { l: Math.max(c.l, a.left), t: Math.max(c.t, a.top), rt: Math.min(c.rt, a.right), b: Math.min(c.b, a.bottom) };
      }
      const cw = c.rt - c.l, ch = c.b - c.t;
      if (cw <= 0 || ch <= 0) { img.classList.add('sk-done'); return done(); }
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
        .finished.then(() => { ghost.remove(); edge.remove(); done(); });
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

// Tablet and desktop: white pencil notes in the margin, pointing at the real spacing and auto layout from the Figma file.
// Each image lists its notes in data-notes: x/y in the image's own pixels, t the text, side l or r, span an optional measured stretch.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('DOMContentLoaded', () => {
    const imgs = [...document.querySelectorAll('img[data-notes]')];
    if (!imgs.length) return;
    const layer = document.createElement('div');
    layer.className = 'sk-notes';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    const drawn = new Set(), hot = new Set();

    // Where the picture itself sits inside its img box (object-fit: contain leaves bands around it)
    const box = img => {
      const r = img.getBoundingClientRect(), nw = img.naturalWidth, nh = img.naturalHeight;
      const s = getComputedStyle(img).objectFit === 'contain' ? Math.min(r.width / nw, r.height / nh) : r.width / nw;
      return { x: r.left + scrollX + (r.width - nw * s) / 2, y: r.top + scrollY + (r.height - nh * s) / 2, w: nw * s, s };
    };
    const NS = 'http://www.w3.org/2000/svg';
    const mark = (g, tag, attrs) => { const el = document.createElementNS(NS, tag); el.setAttribute('pathLength', 1); for (const k in attrs) el.setAttribute(k, attrs[k]); g.append(el); };

    const render = () => {
      layer.textContent = '';
      if (innerWidth < 768) return;
      const tablet = innerWidth < 1100, GAP = 28, W = 210;
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', document.documentElement.scrollWidth);
      svg.setAttribute('height', document.documentElement.scrollHeight);
      layer.append(svg);
      imgs.forEach((img, i) => {
        // data-notes-zoom: a thumbnail in a grid has no clear margin beside it, so its notes show only in the enlarged view
        if (!img.naturalWidth || !img.getClientRects().length || 'notesZoom' in img.dataset) return;
        const b = box(img), g = document.createElementNS(NS, 'g'), on = drawn.has(img) || reduce;
        const frame = img.closest('.scroll-frame')?.getBoundingClientRect(); // a scrolling frame: only notes whose spot is in view
        g.dataset.i = i;
        if (on) g.classList.add('on', 'still');
        svg.append(g);
        const last = { l: -1e9, r: -1e9 };
        JSON.parse(img.dataset.notes).sort((a, c) => a.y - c.y).forEach((n, k) => {
          const side = tablet ? 'r' : n.side;
          const room = side === 'l' ? b.x - GAP - 16 : innerWidth - (b.x + b.w) - GAP - 16;
          if (room < 140) return; // no clear margin here: leave the image alone
          const w = Math.min(room, W), px = b.x + n.x * b.s, py = b.y + n.y * b.s;
          if (frame && (py < frame.top + scrollY + 8 || py > frame.bottom + scrollY - 8)) return;
          const ly = Math.max(py, last[side] + 56);
          last[side] = ly;
          const lx = side === 'l' ? b.x - GAP : b.x + b.w + GAP;
          const d = (k * 0.25) + 's', key = i + ':' + k, nk = document.createElementNS(NS, 'g');
          nk.dataset.k = key;
          if (hot.has(key)) nk.classList.add('hot');
          g.append(nk);
          if (n.a) { // the part of the screen this note is about: a loose pencil box, shown on hover
            const j = () => (Math.random() - 0.5) * 3, [ax, ay, aw, ah] = [b.x + n.a[0] * b.s - 6, b.y + n.a[1] * b.s - 6, n.a[2] * b.s + 12, n.a[3] * b.s + 12];
            mark(nk, 'path', { class: 'area', d: `M${ax + j()},${ay + j()} L${ax + aw + j()},${ay + j()} L${ax + aw + j()},${ay + ah + j()} L${ax + j()},${ay + ah + j()} Z` });
          }
          // Leader: a slightly bowed pencil line from the note to the spot, with a small circle on the spot
          const sx = lx + (side === 'l' ? 6 : -6), mx = (sx + px) / 2, my = (ly + py) / 2 - 10;
          mark(nk, 'path', { d: `M${sx},${ly} Q${mx},${my} ${px},${py}`, style: `--d:${d}` });
          mark(nk, 'circle', { cx: px, cy: py, r: 4, style: `--d:${d}` });
          if (n.span) { // the measured stretch, with end ticks
            const [x1, y1, x2, y2] = n.span.map((v, j) => j % 2 ? b.y + v * b.s : b.x + v * b.s);
            const vert = Math.abs(x2 - x1) < Math.abs(y2 - y1);
            mark(nk, 'path', { d: `M${x1},${y1} L${x2},${y2}` + (vert ? ` M${x1 - 5},${y1} L${x1 + 5},${y1} M${x2 - 5},${y2} L${x2 + 5},${y2}` : ` M${x1},${y1 - 5} L${x1},${y1 + 5} M${x2},${y2 - 5} L${x2},${y2 + 5}`), style: `--d:${d}` });
          }
          const note = document.createElement('p');
          note.className = 'sk-note ' + side + (on ? ' on still' : '') + (hot.has(key) ? ' hot' : '');
          note.dataset.i = i;
          note.dataset.k = key;
          // One span per letter so the note can be written out letter by letter
          n.t.split('\n').forEach((line, li) => {
            if (li) note.append(document.createElement('br'));
            [...line].forEach(ch => { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; c.style.setProperty('--c', note.querySelectorAll('.ch').length); note.append(c); });
          });
          Object.assign(note.style, { top: ly + 'px', left: (side === 'l' ? lx - w : lx) + 'px', width: w + 'px', '--d': d });
          layer.append(note);
        });
      });
      // 'still' only stops the redraw from replaying; drop it so the next hover animates
      requestAnimationFrame(() => layer.querySelectorAll('.still').forEach(el => el.classList.remove('still')));
    };
    const show = img => {
      drawn.add(img);
      layer.querySelectorAll(`[data-i="${imgs.indexOf(img)}"]`).forEach(n => n.classList.add('on'));
    };

    // A small gold pencil, drawn with its point (write) or its eraser (erase) at the spot it is moved to
    const pencil = mode => {
      const pen = document.createElement('div');
      pen.className = 'sk-pen';
      pen.innerHTML = `<svg width="1" height="1" overflow="visible"><g transform="${mode === 'erase' ? 'rotate(-140) translate(-50,0)' : 'rotate(-40)'}" stroke="rgba(0,0,0,.35)" stroke-width=".6">
        <polygon points="6,-5 15,-5 15,5 6,5 0,0" fill="#e6cf9f"/><polygon points="0,0 4,-1.6 4,1.6" fill="#3a3b40"/>
        <rect x="15" y="-5" width="26" height="10" fill="#DAA520"/><rect x="41" y="-5" width="4" height="10" fill="#c4c7cc"/>
        <rect x="45" y="-5" width="5" height="10" rx="1.5" fill="#f0a9b4"/></g></svg>`;
      layer.append(pen);
      return pen;
    };
    const at = (el, layerRect) => { const r = el.getBoundingClientRect(); return { l: r.left - layerRect.left, t: r.top - layerRect.top, r: r.right - layerRect.left, b: r.bottom - layerRect.top }; };
    const els = key => [...layer.querySelectorAll(`[data-k="${key}"]`)];
    const timers = new Map(), erasing = new Map();

    // Write: the box and leader draw (CSS), and the pencil follows the letters as each one appears
    const PRE = 500, PER = 45; // must match the .ch transition delay in sketch.css
    const write = key => {
      clearTimeout(timers.get(key));
      timers.delete(key);
      if (erasing.has(key)) { erasing.get(key).forEach(a => a.cancel()); erasing.delete(key); } // caught mid-erase: put it straight back
      if (hot.has(key)) return;
      hot.add(key);
      els(key).forEach(el => el.classList.add('hot'));
      const note = layer.querySelector(`p[data-k="${key}"]`);
      if (!note || reduce) return;
      const lr = layer.getBoundingClientRect(), chars = [...note.querySelectorAll('.ch')];
      const total = PRE + chars.length * PER + 250;
      const pts = chars.map((c, i) => { const p = at(c, lr); return { transform: `translate(${p.r}px, ${p.b - 5}px)`, opacity: 1, offset: (PRE + (i + 1) * PER) / total }; });
      const first = at(chars[0], lr), last = pts[pts.length - 1];
      const pen = pencil('write');
      pen.animate([
        { transform: `translate(${first.l + 30}px, ${first.b - 30}px)`, opacity: 0, offset: 0 },
        { transform: `translate(${first.l}px, ${first.b - 5}px)`, opacity: 1, offset: (PRE - 60) / total },
        ...pts,
        { transform: last.transform.replace(/\)$/, '') + ') translate(24px, -24px)', opacity: 0, offset: 1 }
      ], { duration: total, easing: 'linear' }).finished.catch(() => {}).then(() => pen.remove());
    };

    // Erase: 8 seconds after the pointer leaves, the pencil flips to its eraser and scrubs the note away
    const erase = key => {
      timers.delete(key);
      const note = layer.querySelector(`p[data-k="${key}"]`), g = layer.querySelector(`g[data-k="${key}"]`);
      const clear = () => {
        erasing.delete(key);
        hot.delete(key);
        els(key).forEach(el => { el.classList.add('still'); el.classList.remove('hot'); });
        [note, g].forEach(el => el && el.getAnimations({ subtree: true }).forEach(a => a.cancel()));
        requestAnimationFrame(() => els(key).forEach(el => el.classList.remove('still')));
      };
      if (!note || reduce) return clear();
      const lr = layer.getBoundingClientRect(), r = at(note, lr), D = 1300, N = 9;
      const pen = pencil('erase');
      const scrub = Array.from({ length: N + 1 }, (_, i) => ({ transform: `translate(${r.l + (r.r - r.l) * i / N}px, ${i % 2 ? r.b - 2 : r.t + 4}px)`, opacity: 1 }));
      scrub[0].opacity = 0;
      const anims = [
        pen.animate([{ transform: `translate(${r.l - 30}px, ${r.t - 20}px)`, opacity: 0 }, ...scrub, { transform: `translate(${r.r + 30}px, ${r.t - 20}px)`, opacity: 0 }], { duration: D, easing: 'ease-in-out' }),
        note.animate([{ clipPath: 'inset(-12px -12px -12px -12px)' }, { clipPath: 'inset(-12px -12px -12px -12px)', offset: 0.12 }, { clipPath: 'inset(-12px -12px -12px 100%)', offset: 0.88 }, { clipPath: 'inset(-12px -12px -12px 100%)' }], { duration: D, fill: 'forwards' }),
        g.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 1, offset: 0.3 }, { opacity: 0, filter: 'blur(2px)' }], { duration: D, fill: 'forwards' })
      ];
      erasing.set(key, anims);
      anims[0].finished.then(() => { pen.remove(); clear(); }, () => pen.remove());
    };

    // With a mouse, a note writes itself in while the pointer is over the part of the screen it describes,
    // stays 8 seconds after the pointer leaves, then gets erased. Touch screens have no hover: there the notes simply stay up.
    if (matchMedia('(hover: hover)').matches) imgs.forEach((img, i) => {
      const set = e => {
        const b = box(img), x = (e.pageX - b.x) / b.s, y = (e.pageY - b.y) / b.s;
        JSON.parse(img.dataset.notes).sort((a, c) => a.y - c.y).forEach((n, k) => {
          const key = i + ':' + k, pad = 12 / b.s;
          const over = e.type === 'mousemove' && drawn.has(img) && n.a && x >= n.a[0] - pad && x <= n.a[0] + n.a[2] + pad && y >= n.a[1] - pad && y <= n.a[1] + n.a[3] + pad;
          if (over) write(key);
          else if (hot.has(key) && !timers.has(key) && !erasing.has(key)) timers.set(key, setTimeout(() => erase(key), 8000));
        });
      };
      img.addEventListener('mousemove', set);
      img.addEventListener('mouseleave', set);
    });

    // Enlarged view: every note for that image at once, in the margins around it. On the image itself only a pencil
    // outline of each area and a line that stops at the outline's edge, so nothing covers what is being looked at.
    const lb = document.getElementById('lightbox'), lbImg = document.getElementById('lightbox-img');
    if (lb && lbImg) {
      const lbLayer = document.createElement('div');
      lbLayer.className = 'sk-lb';
      lbLayer.setAttribute('aria-hidden', 'true');
      lb.append(lbLayer);
      let shown = '';
      const drawLb = () => {
        const open = lb.style.display !== 'none' && lb.style.display !== '';
        const from = open && innerWidth >= 768 && imgs.find(i => i.src === lbImg.src);
        lb.classList.toggle('sk-lb-on', !!from);
        if (!from) { lbLayer.textContent = ''; shown = ''; return; }
        requestAnimationFrame(() => { // after the image has shrunk to make room
          if (!lbImg.naturalWidth) return;
          const again = shown === lbImg.src; // resize: redraw without replaying the drawing
          shown = lbImg.src;
          lbLayer.textContent = '';
          lbLayer.classList.toggle('still', again);
          const r = lbImg.getBoundingClientRect(), s = r.width / lbImg.naturalWidth, tablet = innerWidth < 1100, GAP = 28;
          const svg = document.createElementNS(NS, 'svg');
          lbLayer.append(svg);
          const last = { l: -1e9, r: -1e9 };
          JSON.parse(from.dataset.notes).sort((a, c) => a.y - c.y).forEach((n, k) => {
            const side = tablet ? 'r' : n.side;
            const room = side === 'l' ? r.left - GAP - 16 : innerWidth - r.right - GAP - 16;
            if (room < 140) return;
            const w = Math.min(room, 210), d = (k * 0.2) + 's';
            const ly = Math.max(r.top + n.y * s, last[side] + 56);
            last[side] = ly;
            const lx = side === 'l' ? r.left - GAP : r.right + GAP;
            let tx = r.left + n.x * s, ty = r.top + n.y * s;
            if (n.a) {
              const [ax, ay, aw, ah] = [r.left + n.a[0] * s - 6, r.top + n.a[1] * s - 6, n.a[2] * s + 12, n.a[3] * s + 12];
              mark(svg, 'path', { d: `M${ax},${ay} L${ax + aw},${ay} L${ax + aw},${ay + ah} L${ax},${ay + ah} Z`, style: `--d:${d}` });
              tx = side === 'l' ? ax : ax + aw; // stop at the outline, on the side the note is on
              ty = Math.min(Math.max(ly, ay + 8), ay + ah - 8);
            }
            const sx = lx + (side === 'l' ? 6 : -6);
            mark(svg, 'path', { d: `M${sx},${ly} Q${(sx + tx) / 2},${(ly + ty) / 2 - 8} ${tx},${ty}`, style: `--d:${d}` });
            if (n.span) {
              const [x1, y1, x2, y2] = n.span.map((v, j) => j % 2 ? r.top + v * s : r.left + v * s);
              mark(svg, 'path', { d: `M${x1},${y1} L${x2},${y2} M${x1},${y1 - 5} L${x1},${y1 + 5} M${x2},${y2 - 5} L${x2},${y2 + 5}`, style: `--d:${d}` });
            }
            const note = document.createElement('p');
            note.className = 'sk-note on ' + side;
            note.textContent = n.t;
            Object.assign(note.style, { top: ly + 'px', left: (side === 'l' ? lx - w : lx) + 'px', width: w + 'px', '--d': d });
            lbLayer.append(note);
          });
        });
      };
      new MutationObserver(drawLb).observe(lb, { attributes: true, attributeFilter: ['style'] });
      lbImg.addEventListener('load', drawLb);
      addEventListener('resize', drawLb);
    }

    render();
    addEventListener('load', render);
    imgs.forEach(img => img.addEventListener('load', render)); // lazy images have no size until they load
    if (document.fonts) document.fonts.ready.then(render);
    let t;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(render, 150); });
    let raf = 0;
    document.querySelectorAll('.scroll-frame').forEach(f => f.addEventListener('scroll', () => raf || (raf = requestAnimationFrame(() => { raf = 0; render(); })), { passive: true }));
    // Notes draw in once the image has finished turning from sketch to real (or right away with reduced motion)
    imgs.forEach(img => {
      if (reduce || !document.documentElement.classList.contains('sk-on') || img.skRevealed || img.closest('.scroll-frame')) return show(img); // the scroll frame has no sketch reveal
      img.addEventListener('sk-revealed', () => setTimeout(() => show(img), 200), { once: true });
    });
  });
})();
