const canvas = document.querySelector('.background-particles');
const context = canvas.getContext('2d');

if (context) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const particles = Array.from({ length: 64 }, () => ({
    x: Math.random(),
    y: Math.random(),
    radius: 0.8 + Math.random() * 1.4,
    opacity: 0.16 + Math.random() * 0.2,
    phase: Math.random() * Math.PI * 2,
    speed: 0.16 + Math.random() * 0.16,
  }));
  const pointer = { x: 0, y: 0, active: false, intensity: 0 };
  const reach = 150;

  let width = 0;
  let height = 0;
  let count = 0;
  let frame = 0;
  let lastPaint = 0;

  function draw(seconds) {
    context.clearRect(0, 0, width, height);
    if (pointer.intensity > 0) {
      const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, reach);
      glow.addColorStop(0, 'rgba(133, 164, 135, 0.13)');
      glow.addColorStop(1, 'rgba(133, 164, 135, 0)');
      context.globalAlpha = pointer.intensity;
      context.fillStyle = glow;
      context.fillRect(pointer.x - reach, pointer.y - reach, reach * 2, reach * 2);
    }
    context.fillStyle = '#829c83';

    for (let index = 0; index < count; index++) {
      const { x, y, radius, opacity, phase, speed } = particles[index];
      const angle = phase + seconds * speed;
      let horizontal = x * width + Math.cos(angle) * 18;
      let vertical = y * height + Math.sin(angle) * 12;
      let influence = 0;

      if (pointer.intensity > 0) {
        const dx = horizontal - pointer.x;
        const dy = vertical - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < reach) {
          influence = (1 - distance / reach) ** 2 * pointer.intensity;
          const direction = Math.atan2(dy, dx);
          horizontal += Math.cos(direction) * influence * 32;
          vertical += Math.sin(direction) * influence * 32;
        }
      }

      context.globalAlpha = opacity + influence * 0.36;
      context.beginPath();
      context.arc(horizontal, vertical, radius + influence * 0.8, 0, Math.PI * 2);
      context.fill();
    }
  }

  function tick(now) {
    if (now - lastPaint >= 32) {
      const target = pointer.active ? 1 : 0;
      pointer.intensity += (target - pointer.intensity) * 0.18;
      if (pointer.intensity < 0.01) pointer.intensity = 0;
      draw(now / 1000);
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (document.hidden || reducedMotion.matches) {
      pointer.active = false;
      pointer.intensity = 0;
    }
    draw(reducedMotion.matches ? 0 : performance.now() / 1000);
    if (!document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(tick);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    count = Math.min(particles.length, Math.max(16, Math.round(width * height / 22000)));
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
