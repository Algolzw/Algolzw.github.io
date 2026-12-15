(() => {
  const line = document.querySelector('.tagline');
  if (!line) return;
  const enabled = matchMedia('(min-width: 701px) and (any-hover: hover) and (prefers-reduced-motion: no-preference)');

  line.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || !enabled.matches || line.querySelector('canvas')) return;
    const text = line.querySelector('span');
    const style = getComputedStyle(line);
    const {width, height} = line.getBoundingClientRect();
    if (!width || height > parseFloat(style.lineHeight) * 1.5) return;

    // Sample the actual italic glyphs at twice CSS resolution.
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const padX = 14, padY = 4;
    canvas.width = Math.ceil((width + 2 * padX) * 2);
    canvas.height = Math.ceil((height + 2 * padY) * 2);
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.width = canvas.width / 2 + 'px';
    canvas.style.height = canvas.height / 2 + 'px';
    canvas.style.left = -padX + 'px';
    canvas.style.top = -padY + 'px';

    const marker = document.createElement('i');
    marker.style.display = 'inline-block';
    text.append(marker);
    const baseline = marker.offsetTop;
    marker.remove();
    ctx.scale(2, 2);
    ctx.font = style.fontStyle + ' ' + style.fontSize + ' ' + style.fontFamily;
    ctx.fillText(text.textContent, padX, baseline + padY);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const grains = [];
    const tau = 2 * Math.PI;
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3] / 255;
      if (alpha < .1) continue;
      const x = (i / 4 % canvas.width + .5) / 2;
      const y = (Math.floor(i / 4 / canvas.width) + .5) / 2;
      // Fixed Gaussian offsets keep each grain on a continuous path to its letter.
      const r = Math.sqrt(-2 * Math.log(1 - Math.random()));
      const angle = tau * Math.random();
      grains.push({x, y, alpha, dx: r * Math.cos(angle), dy: r * Math.sin(angle),
        phase: tau * Math.random(), delay: .10 * x / width + .16 * Math.random()});
    }
    if (!grains.length) return;

    const ease = t => t * t * (3 - 2 * t);
    const scatterMs = 360, settleMs = 2800;
    const start = performance.now();
    function draw(now) {
      const elapsed = Math.max(0, now - start);
      if (elapsed >= scatterMs + settleMs || !enabled.matches || document.hidden || Math.abs(line.offsetWidth - width) > 1) {
        canvas.remove();
        text.style.removeProperty('opacity');
        return;
      }
      // Disperse the visible strokes briefly, then denoise at a slower pace.
      const t = elapsed < scatterMs ? 1 - elapsed / scatterMs : (elapsed - scatterMs) / settleMs;
      const blend = ease(Math.max(0, (t - .76) / .24));
      ctx.clearRect(0, 0, canvas.width / 2, canvas.height / 2);
      ctx.fillStyle = style.color;
      for (const g of grains) {
        const u = Math.max(0, (t - g.delay) / (1 - g.delay));
        const noise = (1 - ease(u)) ** 2;
        const drift = Math.sin(g.phase + t * tau * 1.6);
        const x = g.x + noise * (15 * g.dx + 4 * drift);
        const y = g.y + noise * (5.5 * g.dy + 2.5 * Math.cos(g.phase + t * tau * 2));
        const size = .56 + .46 * noise;
        const edge = Math.max(0, Math.min(1, x / 10, (canvas.width / 2 - x) / 10, y / 4, (canvas.height / 2 - y) / 4));
        ctx.globalAlpha = g.alpha * edge * (.95 - .60 * noise) * (1 - blend * blend);
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
      text.style.opacity = blend;
      requestAnimationFrame(draw);
    }
    line.append(canvas);
    draw(start);
  });
})();
