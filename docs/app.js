(() => {
  'use strict';

  const canvas = document.getElementById('roseCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const telegram = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  if (telegram) {
    try {
      telegram.ready();
      telegram.expand();
      telegram.setBackgroundColor('#000000');
      telegram.setHeaderColor('#000000');
      if (telegram.disableVerticalSwipes) telegram.disableVerticalSwipes();
    } catch (_) {}
  }

  const TAU = Math.PI * 2;
  const phrase = 'длятебя✿';
  const glyphs = Array.from(phrase);
  let width = 0, height = 0, dpr = 1, points = [], dust = [], startTime = performance.now();
  let frame = 0;

  function seeded(seed) {
    let x = seed >>> 0;
    return () => {
      x = (x * 1664525 + 1013904223) >>> 0;
      return x / 4294967296;
    };
  }

  function addPetalCloud(rng, layer, count, length, petalWidth, baseRadius, baseZ, samples) {
    const layerPhase = layer * 0.37;
    for (let petal = 0; petal < count; petal++) {
      const angle = (petal / count) * TAU + layerPhase;
      for (let i = 0; i < samples; i++) {
        const u = 0.045 + rng() * 0.93;
        const v = (rng() * 2 - 1);
        const profile = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.62) * (0.32 + 0.68 * u);
        const xLocal = baseRadius + u * length;
        const yLocal = v * petalWidth * profile + 0.10 * petalWidth * Math.sin(Math.PI * u);
        const edge = Math.pow(Math.abs(v), 1.75);
        const zLocal = baseZ + length * (0.22 * Math.sin(Math.PI * u) - 0.14 * u * u)
          + length * (0.105 * edge * u) - 0.11 * length * edge;
        const ca = Math.cos(angle), sa = Math.sin(angle);
        points.push({
          x: xLocal * ca - yLocal * sa,
          y: xLocal * sa + yLocal * ca,
          z: zLocal + 0.035 * Math.sin(petal * 3.1 + u * 5 + layer),
          scatterX: (rng() - 0.5) * 1.8,
          scatterY: (rng() - 0.5) * 1.8,
          scatterZ: (rng() - 0.5) * 0.8,
          phase: rng() * TAU,
          speed: 0.55 + rng() * 1.25,
          char: glyphs[Math.floor(rng() * glyphs.length)],
          white: rng() < (layer === 1 ? 0.16 : 0.10),
          size: 0.76 + rng() * 0.64,
          layer
        });
      }
    }
  }

  function buildFlower() {
    points = [];
    const rng = seeded(913725);
    addPetalCloud(rng, 0, 7, 0.52, 0.18, 0.015, 0.24, 78);
    addPetalCloud(rng, 1, 9, 0.78, 0.235, 0.035, 0.075, 78);
    addPetalCloud(rng, 2, 11, 0.98, 0.255, 0.065, -0.10, 78);

    for (let i = 0; i < 130; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 0.19;
      points.push({
        x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.17 + rng() * 0.12,
        scatterX: (rng() - .5) * 1.2, scatterY: (rng() - .5) * 1.2,
        scatterZ: (rng() - .5) * .5, phase: rng() * TAU,
        speed: .5 + rng(), char: glyphs[Math.floor(rng() * glyphs.length)],
        white: rng() < .24, size: .7 + rng() * .65, layer: 0
      });
    }

    dust = [];
    for (let i = 0; i < 95; i++) {
      dust.push({ x: rng(), y: rng(), r: .35 + rng() * 1.2, a: .06 + rng() * .2, p: rng() * TAU });
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBackground(t) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    for (const p of dust) {
      const alpha = p.a * (0.55 + 0.45 * Math.sin(t * 0.0007 + p.p));
      ctx.fillStyle = `rgba(211, 77, 146, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.r, 0, TAU);
      ctx.fill();
    }
  }

  function project(p, yaw, pitch, scale, cx, cy, bloom, elapsed) {
    const drift = 0.006 * Math.sin(elapsed * 0.0012 + p.phase);
    let x = p.x + p.scatterX * (1 - bloom) * 0.14;
    let y = p.y + p.scatterY * (1 - bloom) * 0.14;
    let z = p.z + p.scatterZ * (1 - bloom) * 0.12;
    x += drift;

    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const xr = x * cyaw - z * syaw;
    const zr = x * syaw + z * cyaw;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const yr = y * cp - zr * sp;
    const depth = y * sp + zr * cp;
    const perspective = 1 / (1.0 + depth * 0.17);
    const pulse = 1 + 0.012 * Math.sin(elapsed * 0.0017);
    return {
      x: cx + xr * scale * perspective * pulse,
      y: cy + yr * scale * perspective * pulse,
      depth,
      perspective
    };
  }

  function render(now) {
    frame = requestAnimationFrame(render);
    const elapsed = now - startTime;
    const intro = Math.min(1, Math.max(0, elapsed / 2600));
    const bloom = intro * intro * (3 - 2 * intro);
    drawBackground(now);

    const scale = Math.min(width * 0.31, height * 0.255);
    const cx = width * 0.5;
    const cy = height * (height < 650 ? 0.385 : 0.405);
    const yaw = now * 0.00023;
    const pitch = -0.17 + 0.065 * Math.sin(now * 0.00033);

    const projected = points.map(p => ({ p, q: project(p, yaw, pitch, scale, cx, cy, bloom, elapsed) }));
    projected.sort((a, b) => a.q.depth - b.q.depth);

    for (const item of projected) {
      const { p, q } = item;
      const twinkle = 0.72 + 0.28 * Math.sin(now * 0.001 * p.speed + p.phase);
      const depthShade = Math.max(0.35, Math.min(1.35, 0.86 + q.depth * 0.12));
      const alpha = Math.min(1, (0.28 + 0.60 * bloom) * twinkle * depthShade);
      const light = p.white || (p.layer === 0 && Math.sin(p.phase + now * 0.0002) > 0.91);
      const r = light ? 249 : 238;
      const g = light ? 209 : (p.layer === 2 ? 40 : 57);
      const b = light ? 238 : (p.layer === 0 ? 138 : 151);
      const fontSize = Math.max(4.2, Math.min(12.8, (width / 39) * p.size * q.perspective));

      ctx.globalAlpha = alpha;
      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (light) {
        ctx.shadowColor = 'rgba(255, 190, 235, .8)';
        ctx.shadowBlur = 7;
      } else {
        ctx.shadowColor = 'rgba(238, 20, 116, .48)';
        ctx.shadowBlur = 5;
      }
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      const disperse = (1 - bloom) * Math.sin(now * 0.001 + p.phase) * 18;
      ctx.fillText(p.char, q.x + disperse, q.y - disperse * 0.34);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  buildFlower();
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(resize, 180), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else { startTime = performance.now() - 2600; frame = requestAnimationFrame(render); }
  });
  frame = requestAnimationFrame(render);
})();