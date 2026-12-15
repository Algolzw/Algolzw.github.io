(() => {
  const still = document.querySelector('.logo img');
  const animate = matchMedia('(min-width: 701px) and (prefers-reduced-motion: no-preference)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = canvas.height = Number(still.getAttribute('width')) * 4;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const tau = 2 * Math.PI;
  const turn = tau / 3;
  const sinTurn = Math.sin(turn);
  const lap = 30000;
  const a = 1.04;
  const scale = 9.2;
  const cy = 32 + (a - a * a / 16) * scale / 2;
  ctx.scale(canvas.width / 64, canvas.height / 64);
  ctx.translate(32, cy);

  // Trace one lobe of the original SVG, starting at its undercrossing.
  // Store arc lengths so the dots keep their spacing through tight bends.
  function trace(row) {
    const points = [];
    const start = Math.acos(-a / 4) - turn;
    let length = 0;
    for (let i = 0; i <= 360; i++) {
      const t = start + turn * i / 360;
      const dx = a * Math.cos(t) + 4 * Math.cos(2 * t);
      const dy = -a * Math.sin(t) + 4 * Math.sin(2 * t);
      const offset = row * (3.75 + .57 * Math.sin(3 * t + .28)) / Math.hypot(dx, dy);
      const x = scale * (a * Math.sin(t) + 2 * Math.sin(2 * t)) + offset * dy;
      const y = scale * (a * Math.cos(t) - 2 * Math.cos(2 * t)) - offset * dx;
      if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
      const depth = (1 + Math.sin(3 * t)) / 2;
      const alpha = 0.36 + 0.64 * depth ** .65 + .105 * Math.cos(3 * t) * row;
      const radius = (1.44 + 0.42 * depth) * (.97 + .065 * Math.cos(row * 1.5));
      points.push({x, y, length, alpha, radius});
    }
    return {points, length, count: Math.round(length / 4.1)};
  }

  function dot(x, y, r) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, tau);
  }

  let tracks, frame, last, elapsed = 0;
  function draw(phase) {
    ctx.clearRect(-32, -cy, 64, 64);
    for (const {points, length, count} of tracks) {
      const shift = phase * count % 1;
      let i = 1;
      for (let j = 0; j < count; j++) {
        const u = (j + shift) / count;
        const distance = u * length;
        // Fade the returning strand beneath the one crossing in front.
        const edge = Math.min(distance, length - distance);
        if (edge < 5) continue;
        while (points[i].length < distance) i++;
        const p = points[i - 1], q = points[i];
        const f = (distance - p.length) / (q.length - p.length);
        const x = p.x + f * (q.x - p.x);
        const y = p.y + f * (q.y - p.y);
        const radius = p.radius * (1 + .065 * Math.cos(tau * (u - phase)));
        ctx.globalAlpha = Math.min(1, p.alpha) * Math.min(1, (edge - 5) / 2);
        ctx.beginPath();
        dot(x, y, radius);
        dot(-.5 * x - sinTurn * y, sinTurn * x - .5 * y, radius);
        dot(-.5 * x + sinTurn * y, -sinTurn * x - .5 * y, radius);
        ctx.fill();
      }
    }
  }

  function tick(now) {
    if (now - last >= 1000 / 30) {
      elapsed += Math.min(now - last, 100);
      last = now;
      draw(elapsed * 3 / lap);
    }
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (!animate.matches) {
      canvas.replaceWith(still);
      return;
    }
    if (document.hidden) return;
    tracks ??= [-1, 0, 1].map(trace);
    last = performance.now();
    draw(elapsed * 3 / lap);
    still.replaceWith(canvas);
    frame = requestAnimationFrame(tick);
  }
  animate.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
})();
