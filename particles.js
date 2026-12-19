const canvas = document.querySelector('.background-particles');
const context = canvas.getContext('2d');

if (context) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const particles = [];
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, time: 0, active: false };
  const margin = 26;
  const reach = 132;
  const color = '#708d78';

  let width = 0;
  let height = 0;
  let linkDistance = 0;
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;

  function makeParticle() {
    return {
      x: Math.random() * (width + margin * 2) - margin,
      y: Math.random() * (height + margin * 2) - margin,
      heading: Math.random() * Math.PI * 2,
      speed: 17 + Math.random() * 19,
      phase: Math.random() * Math.PI * 2,
      turn: 0.35 + Math.random() * 0.45,
      radius: 0.95 + Math.random() * 0.95,
      opacity: 0.32 + Math.random() * 0.23,
      offsetX: 0, offsetY: 0,
      vx: 0, vy: 0,
    };
  }

  function wrap(position, size) {
    if (position < -margin) return position + size + margin * 2;
    if (position > size + margin) return position - size - margin * 2;
    return position;
  }

  function update(dt) {
    elapsed += dt;
    const damping = Math.exp(-5 * dt);
    const wakeDecay = Math.exp(-8 * dt);

    for (const p of particles) {
      const angle = p.heading + Math.sin(elapsed * p.turn + p.phase) * 0.65;
      p.x = wrap(p.x + Math.cos(angle) * p.speed * dt, width);
      p.y = wrap(p.y + Math.sin(angle) * p.speed * dt, height);

      let forceX = -p.offsetX * 7;
      let forceY = -p.offsetY * 7;
      if (pointer.active) {
        const dx = p.x + p.offsetX - pointer.x;
        const dy = p.y + p.offsetY - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < reach) {
          const falloff = (1 - distance / reach) ** 2;
          const push = 1050 / (distance + 14);
          forceX += (dx * push + pointer.vx * 1.2) * falloff;
          forceY += (dy * push + pointer.vy * 1.2) * falloff;
        }
      }

      p.vx = (p.vx + forceX * dt) * damping;
      p.vy = (p.vy + forceY * dt) * damping;
      p.offsetX += p.vx * dt;
      p.offsetY += p.vy * dt;
    }

    pointer.vx *= wakeDecay;
    pointer.vy *= wakeDecay;
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    const points = particles.map(p => {
      const x = p.x + p.offsetX;
      const y = p.y + p.offsetY;
      const edge = Math.min(p.x, p.y, width - p.x, height - p.y);
      const visibility = Math.max(0, Math.min(1, (edge + margin) / (margin + 18)));
      return { x, y, visibility, radius: p.radius, opacity: p.opacity };
    });

    context.lineWidth = 0.8;
    context.strokeStyle = color;
    const limit = linkDistance ** 2;
    for (let index = 0; index < points.length; index++) {
      const first = points[index];
      for (let next = index + 1; next < points.length; next++) {
        const second = points[next];
        const squared = (first.x - second.x) ** 2 + (first.y - second.y) ** 2;
        if (squared >= limit) continue;

        const strength = 1 - Math.sqrt(squared) / linkDistance;
        context.globalAlpha = 0.41 * strength * Math.min(first.visibility, second.visibility);
        context.beginPath();
        context.moveTo(first.x, first.y);
        context.lineTo(second.x, second.y);
        context.stroke();
      }
    }

    context.fillStyle = color;
    for (const { x, y, radius, opacity, visibility } of points) {
      context.globalAlpha = opacity * visibility;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function tick(now) {
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.035));
    lastTime = now;
    update(dt);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    const animate = !document.hidden && !reducedMotion.matches;
    if (!animate) clearPointer();
    draw();
    if (animate) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (!nextWidth || !nextHeight) return;
    if (particles.length) {
      const horizontalScale = nextWidth / width;
      const verticalScale = nextHeight / height;
      for (const p of particles) {
        p.x *= horizontalScale;
        p.y *= verticalScale;
      }
    }
    width = nextWidth;
    height = nextHeight;
    linkDistance = Math.min(142, width * 0.265);

    const count = Math.max(24, Math.min(116, Math.round(width * height / 13300)));
    while (particles.length < count) particles.push(makeParticle());
    particles.length = count;

    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    syncMotion();
  }

  function clearPointer() {
    pointer.active = false;
    pointer.vx = 0;
    pointer.vy = 0;
  }

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    const dt = (event.timeStamp - pointer.time) / 1000;
    if (pointer.active && dt > 0 && dt < 0.25) {
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      const time = Math.max(0.016, dt, Math.hypot(dx, dy) / 350);
      pointer.vx = dx / time;
      pointer.vy = dy / time;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.time = event.timeStamp;
    pointer.active = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', clearPointer);
  addEventListener('blur', clearPointer);
  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  resize();
}
