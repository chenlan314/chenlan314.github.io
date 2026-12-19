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

  let width = 0;
  let height = 0;
  let count = 0;
  let frame = 0;
  let lastPaint = 0;

  function draw(seconds) {
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#829c83';

    for (let index = 0; index < count; index++) {
      const { x, y, radius, opacity, phase, speed } = particles[index];
      const angle = phase + seconds * speed;
      const horizontal = x * width + Math.cos(angle) * 18;
      const vertical = y * height + Math.sin(angle) * 12;

      context.globalAlpha = opacity;
      context.beginPath();
      context.arc(horizontal, vertical, radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function tick(now) {
    if (now - lastPaint >= 32) {
      draw(now / 1000);
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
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

  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  resize();
}
