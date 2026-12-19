const canvas = document.querySelector('.background-particles');
const context = canvas.getContext('2d');

if (context) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, active: false };
  const strandLength = 8;
  const reach = 135;
  const makeFilaments = layout => layout.map(([x, y, angle, phase]) => ({
    x, y, angle, phase,
    strands: Array.from({ length: 2 }, () => Array.from({ length: strandLength }, () => ({
      x: 0, y: 0, offsetX: 0, offsetY: 0,
    }))),
  }));

  const wide = makeFilaments([
    [.08, .18, -.72, .4], [.13, .07, .3, 1.5], [.085, .51, .6, 3.1],
    [.14, .81, -.86, 2.5], [.35, .87, .35, 3.8], [.78, .10, -.45, 4.6],
    [.91, .21, .65, .9], [.92, .50, -.45, 5.1], [.89, .79, .85, 3.5],
    [.65, .92, -.32, 2.4],
  ]);
  const narrow = makeFilaments([
    [.79, .068, -.45, .6], [.09, .31, .85, 2.4], [.91, .54, -.8, 1.9],
    [.07, .74, .5, 3.6], [.87, .89, -.3, 4.9],
  ]);

  let width = 0;
  let height = 0;
  let filaments = wide;
  let frame = 0;
  let lastPaint = 0;

  function updateFilament(filament, seconds, animate) {
    const { x, y, angle, phase, strands } = filament;
    const drift = seconds * 0.24 + phase;
    const centerX = x * width + Math.cos(drift) * 15;
    const centerY = y * height + Math.sin(drift * 0.81 + phase) * 13;
    const rotation = angle + Math.sin(drift * 0.64) * 0.12;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const spacing = Math.min(12.5, width * 0.026);
    const amplitude = spacing * 0.86;
    const easing = animate ? 0.19 : 1;

    for (let side = 0; side < strands.length; side++) {
      for (let index = 0; index < strandLength; index++) {
        const node = strands[side][index];
        const length = (index - (strandLength - 1) / 2) * spacing;
        const wave = Math.sin(index * 0.79 + seconds * 0.31 + phase + side * Math.PI) * amplitude;
        const baseX = centerX + length * cos - wave * sin;
        const baseY = centerY + length * sin + wave * cos;
        let targetX = 0;
        let targetY = 0;

        if (animate && pointer.active) {
          const dx = baseX - pointer.x;
          const dy = baseY - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < reach) {
            const force = (1 - distance / reach) ** 2 * 48;
            const direction = Math.atan2(dy, dx);
            targetX = Math.cos(direction) * force;
            targetY = Math.sin(direction) * force;
          }
        }

        node.offsetX += (targetX - node.offsetX) * easing;
        node.offsetY += (targetY - node.offsetY) * easing;
        node.x = baseX + node.offsetX;
        node.y = baseY + node.offsetY;
      }
    }
  }

  function draw(seconds, animate) {
    context.clearRect(0, 0, width, height);
    for (const filament of filaments) updateFilament(filament, seconds, animate);

    context.beginPath();
    for (const { strands: [first, second] } of filaments) {
      for (let index = 0; index < strandLength; index += 2) {
        context.moveTo(first[index].x, first[index].y);
        context.lineTo(second[index].x, second[index].y);
      }
    }
    context.lineWidth = 0.65;
    context.strokeStyle = 'rgba(113, 146, 119, 0.20)';
    context.stroke();

    context.beginPath();
    for (const { strands } of filaments) {
      for (const strand of strands) {
        context.moveTo(strand[0].x, strand[0].y);
        for (let index = 1; index < strand.length; index++) {
          context.lineTo(strand[index].x, strand[index].y);
        }
      }
    }
    context.lineWidth = 0.8;
    context.strokeStyle = 'rgba(113, 146, 119, 0.31)';
    context.stroke();

    const radius = filaments === wide ? 1.35 : 1.15;
    context.beginPath();
    for (const { strands } of filaments) {
      for (const strand of strands) {
        for (const { x, y } of strand) {
          context.moveTo(x + radius, y);
          context.arc(x, y, radius, 0, Math.PI * 2);
        }
      }
    }
    context.fillStyle = 'rgba(113, 146, 119, 0.44)';
    context.fill();
  }

  function tick(now) {
    if (now - lastPaint >= 32) {
      draw(now / 1000, true);
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    const animate = !document.hidden && !reducedMotion.matches;
    if (!animate) pointer.active = false;
    draw(reducedMotion.matches ? 0 : performance.now() / 1000, animate);
    if (animate) frame = requestAnimationFrame(tick);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    filaments = width < 624 ? narrow : wide;
    syncMotion();
  }

  function clearPointer() {
    pointer.active = false;
  }

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', clearPointer);
  addEventListener('blur', clearPointer);
  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  resize();
}
