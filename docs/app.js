(() => {
  'use strict';

  const canvas = document.getElementById('roseCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const tg = window.Telegram?.WebApp;

  if (tg) {
    try {
      tg.ready();
      tg.expand();
      tg.setBackgroundColor('#000000');
      tg.setHeaderColor('#000000');
      tg.disableVerticalSwipes?.();
    } catch (_) {}
  }

  const TAU = Math.PI * 2;
  const WORD = 'для тебя';
  let w = 0, h = 0, dpr = 1, frame = 0, started = performance.now();
  let sparkles = [];

  const rand = (seed) => {
    let n = seed >>> 0;
    return () => {
      n = (n * 1664525 + 1013904223) >>> 0;
      return n / 4294967296;
    };
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeSparkles();
  }

  function makeSparkles() {
    const random = rand(20260316);
    sparkles = Array.from({ length: 68 }, () => ({
      x: random(), y: random(), r: 0.4 + random() * 1.1,
      phase: random() * TAU, speed: 0.5 + random() * 1.4
    }));
  }

  function background(t) {
    ctx.fillStyle = '#030106';
    ctx.fillRect(0, 0, w, h);
    for (const s of sparkles) {
      const alpha = 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.001 * s.speed + s.phase));
      ctx.fillStyle = `rgba(246, 115, 177, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
      ctx.fill();
    }
  }

  function petalPoint(p, u, v) {
    const widthProfile = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.68)
      * (0.48 + 0.72 * u);
    const halfWidth = p.width * widthProfile;
    const radial = p.root + u * p.length;
    const across = v * halfWidth;
    const xLocal = radial;
    const yLocal = across;
    const edge = Math.abs(v);
    const curl = Math.pow(Math.max(0, (u - 0.72) / 0.28), 2);
    const zLocal = p.z
      + p.dome * Math.sin(Math.PI * u)
      - p.cup * edge * edge
      + p.lip * curl * (0.35 + edge * 0.65)
      + 0.018 * Math.sin(u * 7 + p.phase) * (1 - edge);

    // Keep the petal rooted at its radial position, but rotate its
    // individual axis slightly so the lower petals fan naturally.
    const axis = p.angle + (p.twist || 0);
    const c = Math.cos(axis), s = Math.sin(axis);
    return {
      x: xLocal * c - yLocal * s,
      y: xLocal * s + yLocal * c,
      z: zLocal
    };
  }

  function makePetals() {
    const petals = [];
    const layers = [
      { count: 10, root: 0.10, length: 0.64, width: 0.235, z: -0.08, dome: 0.105, cup: 0.055, lip: 0.105, offset: 0.16, color: 0 },
      { count: 8, root: 0.035, length: 0.49, width: 0.205, z: 0.015, dome: 0.125, cup: 0.065, lip: 0.09, offset: 0.48, color: 1 },
      { count: 7, root: 0.005, length: 0.345, width: 0.165, z: 0.105, dome: 0.12, cup: 0.075, lip: 0.07, offset: 0.12, color: 2 },
      { count: 5, root: 0.0, length: 0.235, width: 0.125, z: 0.195, dome: 0.105, cup: 0.075, lip: 0.055, offset: 0.5, color: 3 }
    ];

    layers.forEach((layer, li) => {
      for (let i = 0; i < layer.count; i++) {
        petals.push({
          ...layer,
          layerIndex: li,
          angle: (i / layer.count) * TAU + layer.offset,
          // A slight per-petal twist keeps neighboring petals from pointing
          // in one rigid direction, especially along the lower edge.
          twist: Math.sin(i * 2.37 + li * 1.61) * (li === 0 ? 0.30 : 0.22),
          phase: i * 1.7 + li * 0.83,
          // Four outer petals carry one well-spaced inscription each.
          label: li === 0 && [0, 2, 5, 7].includes(i),
          color: layer.color + ((i % 3) - 1) * 0.08
        });
      }
    });
    return petals;
  }

  const petals = makePetals();

  function project(p, angle, scale, cx, cy, tilt) {
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const x = p.x * ca - p.y * sa;
    const y = p.x * sa + p.y * ca;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const yy = y * ct - p.z * st;
    const depth = y * st + p.z * ct;
    const perspective = 1 / (1 + depth * 0.13);
    return {
      x: cx + x * scale * perspective,
      y: cy + yy * scale * 0.84 * perspective,
      depth,
      perspective
    };
  }

  function drawStem(cx, cy, scale, t) {
    const sway = Math.sin(t * 0.00038) * scale * 0.025;
    const topX = cx + sway;
    const topY = cy + scale * 0.40;
    const bottomY = Math.min(h * 0.77, cy + scale * 2.12);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.bezierCurveTo(cx - scale * 0.09, cy + scale * 0.90,
      cx + scale * 0.10 + sway, cy + scale * 1.55,
      cx + scale * 0.015, bottomY);
    const stem = ctx.createLinearGradient(cx - 10, topY, cx + 10, bottomY);
    stem.addColorStop(0, '#6dba72');
    stem.addColorStop(0.55, '#287344');
    stem.addColorStop(1, '#17482e');
    ctx.strokeStyle = stem;
    ctx.lineWidth = Math.max(3, scale * 0.027);
    ctx.shadowColor = 'rgba(27, 180, 95, .18)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    drawLeaf(cx - scale * 0.02, cy + scale * 1.18, -1, scale);
    drawLeaf(cx + scale * 0.025, cy + scale * 1.55, 1, scale);
    ctx.restore();
  }

  function drawLeaf(x, y, direction, scale) {
    const len = scale * 0.39;
    const wid = scale * 0.15;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(direction * -0.55);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * .18, -wid * 1.05, len * .78, -wid * .85, len, 0);
    ctx.bezierCurveTo(len * .7, wid * .92, len * .22, wid * .75, 0, 0);
    const g = ctx.createLinearGradient(0, -wid, len, wid);
    g.addColorStop(0, '#7bc878');
    g.addColorStop(.52, '#287c48');
    g.addColorStop(1, '#14512f');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(50, 180, 95, .25)';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(157, 231, 151, .48)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(len * .48, 0, len * .94, 0);
    ctx.strokeStyle = 'rgba(175, 230, 160, .52)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  const palette = [
    ['#64102e', '#b51b50', '#ef477e'],
    ['#8d123f', '#dc2c6e', '#ff75a7'],
    ['#b51c59', '#ec4d89', '#ff9cbd'],
    ['#d53270', '#f36b9c', '#ffc0d4']
  ];

  function drawPetal(p, spin, scale, cx, cy, tilt, t) {
    const outline = [];
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      outline.push(project(petalPoint(p, u, 1), spin, scale, cx, cy, tilt));
    }
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      outline.push(project(petalPoint(p, u, -1), spin, scale, cx, cy, tilt));
    }

    ctx.beginPath();
    outline.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.closePath();

    const minY = Math.min(...outline.map(q => q.y));
    const maxY = Math.max(...outline.map(q => q.y));
    const colors = palette[p.color < 0 ? 0 : p.color > 3 ? 3 : Math.round(p.color)];
    const grad = ctx.createLinearGradient(0, minY, 0, maxY);
    grad.addColorStop(0, colors[2]);
    grad.addColorStop(.48, colors[1]);
    grad.addColorStop(1, colors[0]);
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(255, 31, 113, .16)';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 173, 205, .34)';
    ctx.lineWidth = Math.max(.65, scale * .0045);
    ctx.stroke();

    // Keep petal surfaces clean. The phrase is shown once below the flower
    // so overlapping petals never duplicate or collide with the lettering.
  }

  function drawPetalLabel(p, spin, scale, cx, cy, tilt) {
    if (!p.label || scale <= 0) return;
    const u = 0.60;
    const center = project(petalPoint(p, u, 0), spin, scale, cx, cy, tilt);
    const before = project(petalPoint(p, u - 0.045, 0), spin, scale, cx, cy, tilt);
    const after = project(petalPoint(p, u + 0.045, 0), spin, scale, cx, cy, tilt);
    let angle = Math.atan2(after.y - before.y, after.x - before.x);
    // Keep inscriptions upright as the rose rotates.
    if (Math.cos(angle) < 0) angle += Math.PI;

    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(angle);
    const size = Math.max(8, Math.min(13, scale * 0.075));
    ctx.font = `700 ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.6, size * 0.20);
    ctx.strokeStyle = 'rgba(86, 5, 35, .72)';
    ctx.shadowColor = 'rgba(40, 0, 18, .75)';
    ctx.shadowBlur = 4;
    ctx.strokeText(WORD, 0, 0, scale * 0.43);
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#fff0f6';
    ctx.fillText(WORD, 0, 0, scale * 0.43);
    ctx.restore();
  }

  function drawCenter(cx, cy, scale, t) {
    const r = scale * .16;
    const g = ctx.createRadialGradient(cx - r * .28, cy - r * .35, 1, cx, cy, r);
    g.addColorStop(0, '#ffd0e1');
    g.addColorStop(.32, '#f76b9f');
    g.addColorStop(.72, '#b91d59');
    g.addColorStop(1, '#58102f');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(255, 77, 149, .62)';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.00018);
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = i / 90 * Math.PI * 4.2;
      const rr = r * (0.06 + 0.82 * i / 90);
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr * .88;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255, 219, 233, .82)';
    ctx.lineWidth = Math.max(1, scale * .009);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawLegibleMessage(cx, cy, scale, t) {
    const y = cy + scale * 1.02;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.max(19, Math.min(27, scale * .16))}px system-ui, sans-serif`;
    ctx.shadowColor = 'rgba(255, 74, 151, .9)';
    ctx.shadowBlur = 17;
    ctx.fillStyle = '#ffd8e7';
    ctx.fillText(WORD, cx, y);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function render(now) {
    frame = requestAnimationFrame(render);
    const elapsed = now - started;
    const intro = Math.min(1, elapsed / 1900);
    const bloom = intro * intro * (3 - 2 * intro);
    background(now);

    const scale = Math.min(w * .345, h * .235);
    const cx = w * .5;
    const cy = h * (h < 650 ? .34 : .365);
    drawStem(cx, cy, scale, now);

    const spin = now * .00012;
    const tilt = -.14 + .035 * Math.sin(now * .00027);
    const visiblePetals = petals.map(p => {
      const center = project(petalPoint(p, .55, 0), spin, scale * bloom, cx, cy, tilt);
      return { p, depth: center.depth };
    });
    // Draw the outer ring first and the inner curled petals last.
    // Sorting every petal only by depth mixed the layers and produced a
    // compressed, one-direction-looking cluster near the bottom.
    visiblePetals.sort((a, b) =>
      a.p.layerIndex - b.p.layerIndex || a.depth - b.depth
    );
    for (const item of visiblePetals) {
      drawPetal(item.p, spin, scale * bloom, cx, cy, tilt, now);
    }
    // Draw only four labels after the petal surfaces, one per selected outer petal.
    for (const item of visiblePetals) {
      drawPetalLabel(item.p, spin, scale * bloom, cx, cy, tilt);
    }

    drawCenter(cx, cy, scale * bloom, now);
    drawLegibleMessage(cx, cy, scale, now);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(resize, 180), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else { started = performance.now() - 1900; frame = requestAnimationFrame(render); }
  });
  frame = requestAnimationFrame(render);
})();