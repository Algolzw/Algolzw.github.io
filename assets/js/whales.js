(() => {
  const canvas = document.getElementById('whales');
  const pen = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.querySelector('main');
  let width, height, gutter, length, mobile, frame, previous = 0, elapsed = 0;
  let body, fin;

  // Typeset the whale once, then move narrow sections along its spine.
  // Local coordinates run from the tail at x=0 to the nose at x=300.
  function printWhale(flipper, ink) {
    const sheet = document.createElement('canvas');
    sheet.width = 600;
    sheet.height = 320;
    const ctx = sheet.getContext('2d');
    ctx.scale(2, 2);
    ctx.translate(0, 80);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 6px Menlo, monospace';
    let seed = 21;
    function layer(path, symbols, opacity) {
      const shape = new Path2D(path);
      for (let x = 2; x < 300; x += 4) {
        for (let y = -62; y <= 76; y += 6) {
          if (!ctx.isPointInPath(shape, x * 2, (80 + y) * 2)) continue;
          seed = seed * 16807 % 2147483647;
          ctx.globalAlpha = opacity * (.7 + .3 * seed / 2147483647);
          ctx.fillText(symbols[seed % symbols.length], x, y);
        }
      }
    }
    if (flipper) {
      layer('M202 12 Q197 43 126 70 Q154 72 205 44 Q226 30 224 15Z', '%8#x+*', .95);
    } else {
      layer('M52 0 Q14 -9 3 -45 Q38 -42 60 -9 Q67 -1 57 11 Q37 36 2 37 Q17 12 52 0Z', 'x8#@&+', .95);
      layer('M47 -5 C99 -8 145 -42 228 -39 Q281 -37 298 -9 Q303 3 288 15 C227 60 151 27 105 15 Q75 6 47 5Z', '+8#@%&ox', .88);
      layer('M114 -18 Q114 -27 98 -36 Q122 -37 143 -24Z', '#%8+', .95);
      layer('M293 1 C277 39 211 51 143 24 Q227 35 293 1Z', '=-~:;', .84);
      layer('M234 8 Q267 8 295 -4 Q269 14 234 12Z', '##', 1);
      ctx.globalAlpha = 1;
      ctx.clearRect(226, 1, 10, 9);
      ctx.beginPath();
      ctx.arc(231, 5, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return sheet;
  }

  function resize() {
    width = document.documentElement.clientWidth;
    height = innerHeight;
    gutter = main.getBoundingClientRect().left;
    mobile = width <= 700;
    length = mobile ? Math.min(145, width * .3) : Math.min(325, Math.max(164, gutter * .98), height * .43);
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const ink = getComputedStyle(main).getPropertyValue('--link').trim();
    body = printWhale(false, ink);
    fin = printWhale(true, ink);
    draw();
  }

  function swim(right) {
    const time = elapsed * (right ? .185 : .16) + (right ? .22 : Math.PI + .24);
    const beat = elapsed * (right ? 2.15 : 1.8) + (right ? 1.7 : 0);
    const radius = mobile ? width * .06 : Math.max(22, gutter * .23);
    const depth = height * (mobile ? .15 : .28);
    const x = Math.max(gutter * .52, mobile ? width * .115 : 60) + radius * Math.sin(time);
    const y = height * (mobile ? .39 : .51) - depth * Math.cos(time);
    const tilt = Math.atan2(.56 * depth * Math.sin(time), radius * Math.cos(time));
    const size = length / 300 * (right ? .88 : 1);
    pen.save();
    pen.translate(right ? width - x : x, y);
    if (right) pen.scale(-1, 1);
    pen.rotate(tilt);
    pen.scale(size, size);
    pen.translate(-150, 0);
    pen.globalAlpha = mobile ? .19 : .43;
    for (let i = 0; i < 300; i += 3) {
      const tail = Math.max(0, 1 - i / 198);
      const offset = tail * tail * 28 * Math.sin(beat - tail * 2.4);
      pen.drawImage(body, i * 2, 0, 6, 320, i, offset - 80, 3.1, 160);
    }
    pen.save();
    pen.translate(215, 16);
    pen.rotate(.15 * Math.sin(beat * .71));
    pen.drawImage(fin, -215, -96, 300, 160);
    pen.restore();
    // A tiny wake, with particles spreading as they fall behind the flukes.
    pen.font = '9px monospace';
    for (let i = 0; i < 48; i++) {
      const age = (i * .618 + elapsed * .23) % 1;
      pen.globalAlpha = (1 - age) * (mobile ? .15 : .34);
      pen.fillText(i % 5 ? '·' : '°', 29 - 135 * age, Math.sin(i * 71 + age) * (26 + 45 * age));
    }
    pen.restore();
  }

  function draw() {
    pen.clearRect(0, 0, width, height);
    swim(false);
    swim(true);
    // Keep the center column legible when the viewport gets narrow.
    const fade = Math.min(.48 * width, Math.max(gutter + 22, mobile ? width * .24 : 155));
    const mask = pen.createLinearGradient(0, 0, width, 0);
    const edge = Math.max(0, (gutter - 26) / width);
    mask.addColorStop(edge, '#000');
    mask.addColorStop(fade / width, '#0002');
    mask.addColorStop(1 - fade / width, '#0002');
    mask.addColorStop(1 - edge, '#000');
    pen.save();
    pen.globalCompositeOperation = 'destination-in';
    pen.fillStyle = mask;
    pen.fillRect(0, 0, width, height);
    pen.restore();
  }

  function animate(now) {
    if (now - previous >= 33) {
      elapsed += Math.min(now - previous, 80) / 1000;
      previous = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function play() {
    cancelAnimationFrame(frame);
    if (!document.hidden && !reduced.matches) frame = requestAnimationFrame(animate);
  }
  new MutationObserver(resize).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', play);
  reduced.addEventListener('change', play);
  resize();
  play();
})();
