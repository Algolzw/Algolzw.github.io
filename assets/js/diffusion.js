(() => {
  const density = document.querySelector('.density canvas');
  const diffusion = document.querySelector('.diffusion canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 700px)');
  const compact = matchMedia('(max-width: 980px)');
  const background = document.querySelector('.probability');
  const tau = 2 * Math.PI;
  let ink, blue, teal, paper, ctx, frame, last = 0, time = 0;
  let visible = true;

  function prepare(canvas) {
    const scale = Math.min(3, Math.max(canvas === density ? 2 : 1, devicePixelRatio * canvas.clientWidth / 320));
    canvas.width = Math.round(320 * scale);
    canvas.height = Math.round(300 * scale);
    const c = canvas.getContext('2d');
    c.scale(scale, scale);
    c.lineJoin = c.lineCap = 'round';
    return c;
  }

  function stroke(c, points, color, alpha, width = 1) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.strokeStyle = color;
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.stroke();
  }

  // Orthographic projection of the standard bivariate normal, scaled to unit peak.
  function drawDensity(c) {
    const project = (x, y, z) => [160 + x * 28 - y * 20, 194 + x * 9 + y * 13 - z * 150];
    const surface = (x, y) => project(x, y, Math.exp(-.5 * (x * x + y * y)));
    for (let i = -3; i <= 3; i++) {
      stroke(c, [project(i, -3, 0), project(i, 3, 0)], ink, .16, .7);
      stroke(c, [project(-3, i, 0), project(3, i, 0)], ink, .16, .7);
    }
    // Draw the back rows first, occluding the mesh behind the summit.
    const steps = mobile.matches ? 20 : 36;
    const weight = mobile.matches ? 1.65 : .85;
    const coord = i => i * 6 / steps - 3;
    const row = y => Array.from({length: steps + 1}, (_, i) => surface(coord(i), y));
    let back = row(-3);
    for (let j = 1; j <= steps; j++) {
      const y = coord(j);
      const front = row(y);
      c.beginPath();
      for (const [x, v] of [...back, ...front.slice().reverse()]) c.lineTo(x, v);
      c.fillStyle = paper;
      c.globalAlpha = 1;
      c.fill();
      const wash = c.createLinearGradient(0, 45, 0, 240);
      wash.addColorStop(0, blue);
      wash.addColorStop(1, paper);
      c.fillStyle = wash;
      c.globalAlpha = .26;
      c.fill();
      for (let i = 0; i < front.length; i++) {
        stroke(c, [back[i], front[i]], teal, .18 + .42 * Math.exp(-(coord(i) ** 2) * 36 / 110), weight);
      }
      stroke(c, front, blue, .19 + .49 * Math.exp(-y * y / 3), weight);
      back = front;
    }
    stroke(c, [project(-3, 3, 0), project(3, 3, 0), project(3, -3, 0)], ink, .46);
    if (mobile.matches) return;
    c.font = 'italic 15px Georgia, serif';
    c.globalAlpha = .8;
    c.fillStyle = ink;
    c.fillText('x₁', 240, 250);
    c.fillText('x₂', 62, 243);
    c.setLineDash([2, 4]);
    stroke(c, [[160, 43], [191, 23], [214, 23]], ink, .53);
    c.globalAlpha = .82;
    c.fillText('p(x)', 219, 27);
  }

  // The surface is static. Keep its transparent silhouette for depth ordering.
  const mountain = document.createElement('canvas');
  let scene;
  const whales = [
    { radius: 105, altitude: 122, size: 1.3, phase: .86 },
    { radius: 89, altitude: 101, size: 1.12, phase: 3.93 }
  ];

  // Keep glyphs fixed relative to each whale as it turns, without mirroring the text.
  function typeset(whale, color) {
    const tile = document.createElement('canvas');
    const step = 4.4 * whale.size / 1.3;
    const line = step * 1.38;
    tile.width = Math.ceil(144 * 3);
    tile.height = Math.ceil(112 * 3);
    const text = tile.getContext('2d');
    text.scale(3, 3);
    text.font = 'bold ' + (step * 1.6) + 'px Menlo, monospace';
    text.fillStyle = color;
    text.textBaseline = 'middle';
    const alphabet = '0123+56#89=πΣ01%87';
    for (let row = 0; row * line < 112; row++) {
      for (let col = 0; col * step < 144; col++) {
        const index = (col * 7 + row * 13 + col * row * 3) % alphabet.length;
        text.fillText(alphabet[index], col * step, row * line);
      }
    }
    return tile;
  }

  function swim(c, whale, angle) {
    const { radius, altitude, size, phase } = whale;
    const depth = Math.sin(angle);
    const turn = Math.cos(angle);
    const beat = time * .0026 + phase * 3;
    const color = whale === whales[0] ? blue : teal;
    // Project a point along the spine, across the body and down from the spine.
    // The tail follows a delayed wave and the nose points along the orbit.
    function point(x, side = 0, down = 0) {
      const a = angle + x * size / radius;
      const r = radius + side * size;
      const bend = Math.max(0, -x / 35);
      return [
        160 + r * Math.cos(a),
        altitude + .39 * r * Math.sin(a) + size * (down +
          2 * Math.sin(beat * .6) + 8 * bend * bend * Math.sin(beat - bend * 2))
      ];
    }
    function disc(path, [x, y], r) {
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, tau);
    }
    const [cx, cy] = point(0);
    function lettering(path) {
      c.save();
      c.clip(path);
      c.globalAlpha = .9 + .1 * depth;
      c.drawImage(whale.tile, cx - 72, cy - 56, 144, 112);
      c.restore();
    }
    c.save();
    // The bubbles follow the curved wake, rather than rotating with the whale.
    for (let i = 0; i < 9; i++) {
      const age = (time / 2300 + i / 9) % 1;
      const a = angle - (38 + age * 40) * size / radius;
      const x = 160 + radius * Math.cos(a) + 3 * Math.sin(i * 23);
      const y = altitude + .39 * radius * Math.sin(a) - age * 13 + 4 * Math.cos(i * 5);
      c.beginPath();
      c.arc(x, y, (.7 + i % 3 * .45) * size, 0, tau);
      c.strokeStyle = color;
      c.lineWidth = .9;
      c.globalAlpha = .55 * (1 - age);
      c.stroke();
    }

    function flukes() {
      const tail = new Path2D();
      for (const side of [-1, 1]) {
        // Bank the flukes so their split remains visible in side view.
        const bank = side * Math.sin(angle - 35 * size / radius);
        tail.moveTo(...point(-25, 0));
        tail.quadraticCurveTo(...point(-28, side * 11, -3 + bank * 3), ...point(-39, side * 14, -3 + bank * 5));
        tail.quadraticCurveTo(...point(-36, side * 5, -1 + bank * 2), ...point(-32, 0, 0));
        tail.closePath();
      }
      lettering(tail);
    }
    function flipper(side) {
      const fin = new Path2D();
      const flap = 3 * Math.sin(beat * .73);
      fin.moveTo(...point(11, side * 7, 3));
      fin.quadraticCurveTo(...point(6, side * 15, 11 + flap), ...point(-9, side * 19, 12 + flap));
      fin.quadraticCurveTo(...point(-2, side * 9, 4), ...point(4, side * 7, 2));
      lettering(fin);
    }
    if (turn >= 0) flukes();
    const near = depth >= 0 ? 1 : -1;
    flipper(-near);
    const body = new Path2D();
    for (let x = -30; x <= 20; x++) {
      const r = 2 + 9 / (1 + Math.exp(-(x + 6) / 7)) - .055 * Math.max(x - 11, 0) ** 2 / 3;
      disc(body, point(x), size * r);
    }
    lettering(body);
    flipper(near);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold ' + 6 * size + 'px Menlo, monospace';
    for (const side of [-1, 1]) {
      if (side * depth + .36 * turn < 0) continue;
      const eye = point(19, side * 8, 0);
      c.globalAlpha = 1;
      c.strokeStyle = paper;
      c.lineWidth = 1.8;
      c.strokeText('0', ...eye);
      c.fillStyle = ink;
      c.fillText('0', ...eye);
    }
    if (turn < 0) flukes();
    c.restore();
  }

  function drawOrbit() {
    scene.clearRect(0, 0, 320, 300);
    const angle = time * tau / 19500;
    for (const whale of whales) {
      const a = angle + whale.phase;
      if (Math.sin(a) < 0) swim(scene, whale, a);
    }
    scene.drawImage(mountain, 0, 0, 320, 300);
    for (const whale of whales) {
      const a = angle + whale.phase;
      if (Math.sin(a) >= 0) swim(scene, whale, a);
    }
  }

  // Fixed samples keep the same point identities while the noise level changes.
  let seed = 137;
  const uniform = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const normal = () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(tau * uniform());
  const samples = Array.from({length: 540}, (_, i) => ({
    side: i % 2 ? 1 : -1, x: normal(), y: normal(), ex: normal(), ey: normal(),
    radius: .55 + uniform() * 1.2, alpha: .21 + uniform() * .56
  }));

  function drawDiffusion(t) {
    const small = mobile.matches;
    const a = Math.cos(t * Math.PI / 2), s = Math.sin(t * Math.PI / 2);
    const mean = 1.36 * a;
    const sx = Math.hypot(.44 * a, s), sy = Math.hypot(.69 * a, s);
    ctx.clearRect(0, 0, 320, 300);
    ctx.save();
    ctx.translate(160, 150);
    ctx.rotate(-.86);
    // Both Gaussian components share a y marginal. Solve p(x,y) = level
    // for the two y boundaries at each x, splitting disconnected contours.
    const scale = 52;
    const marginal = x => Math.exp(-.5 * ((x - mean) / sx) ** 2)
                        + Math.exp(-.5 * ((x + mean) / sx) ** 2);
    const profile = Array.from({length: 401}, (_, i) => marginal(i / 50 - 4));
    const peak = Math.max(...profile);
    // Interpolate each crossing of the horizontal axis between sample points.
    const crossing = (i, level) => {
      const fraction = (level - profile[i - 1]) / (profile[i] - profile[i - 1]);
      return [((i - 1 + fraction) / 50 - 4) * scale, 0];
    };
    for (let k = 1; k <= 10; k += small ? 2 : 1) {
      const level = peak * Math.exp(-.5 * (k * .28) ** 2);
      let curve = [];
      for (let i = 0; i < profile.length; i++) {
        if (profile[i] >= level) {
          if (!curve.length) curve.push(crossing(i, level));
          curve.push([(i / 50 - 4) * scale, sy * Math.sqrt(2 * Math.log(profile[i] / level)) * scale]);
        } else if (curve.length) {
          curve.push(crossing(i, level));
          ctx.beginPath();
          for (const [x, y] of curve) ctx.lineTo(x, y);
          for (const [x, y] of curve.reverse()) ctx.lineTo(x, -y);
          ctx.closePath();
          ctx.fillStyle = blue;
          ctx.globalAlpha = .013;
          ctx.fill();
          ctx.strokeStyle = blue;
          ctx.globalAlpha = .46 - k * .032;
          ctx.lineWidth = small ? 1.9 : .85;
          ctx.stroke();
          curve = [];
        }
      }
    }
    const count = small ? 280 : samples.length;
    for (let i = 0; i < count; i++) {
      const p = samples[i];
      const x = a * (p.side * 1.36 + .44 * p.x) + s * p.ex;
      const y = a * .69 * p.y + s * p.ey;
      ctx.fillStyle = p.side === 1 ? blue : teal;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(x * scale, y * scale, small ? .35 + 1.55 * p.radius : p.radius, 0, tau);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFrame() {
    drawOrbit();
    drawDiffusion(.12 + .44 * (1 - Math.cos(tau * time / 26000)));
  }

  function tick(now) {
    const interval = mobile.matches ? 1000 / 12 : 50;
    if (now - last >= interval - .5) {
      time += Math.min(now - last, 150);
      last = now;
      drawFrame();
    }
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || motion.matches || (compact.matches && !mobile.matches)) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    const dark = document.documentElement.dataset.theme === 'dark';
    paper = getComputedStyle(document.body).backgroundColor;
    ink = dark ? '#afcaea' : '#41628c';
    blue = dark ? '#91b7ff' : '#366cca';
    teal = dark ? '#62d8db' : '#138892';
    whales[0].tile = typeset(whales[0], blue);
    whales[1].tile = typeset(whales[1], teal);
    scene = prepare(density);
    mountain.width = density.width;
    mountain.height = density.height;
    const mesh = mountain.getContext('2d');
    mesh.setTransform(scene.getTransform());
    mesh.lineJoin = mesh.lineCap = 'round';
    drawDensity(mesh);
    ctx = prepare(diffusion);
    drawFrame();
    updatePlayback();
  }
  new ResizeObserver(refresh).observe(background);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(background);
  new MutationObserver(refresh).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  document.addEventListener('visibilitychange', updatePlayback);
  motion.addEventListener('change', updatePlayback);
  refresh();
})();
