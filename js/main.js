const hero = document.querySelector('.hero');
const canvas = document.querySelector('#digital-rain');
const context = canvas?.getContext('2d');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (hero && canvas && context) {
  let width = 0;
  let height = 0;
  let drops = [];
  let frame = 0;
  let previous = 0;
  let visible = true;

  const random = (min, max) => min + Math.random() * (max - min);
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(240, Math.max(95, Math.round(width / 5)));
    drops = Array.from({ length: count }, () => ({
      x: random(0, width), y: random(-height, height),
      length: random(35, 150), speed: random(12, 38),
      alpha: random(.07, .3), warm: Math.random() < .035
    }));
    draw(0);
  }
  function draw(delta) {
    context.clearRect(0, 0, width, height);
    for (const drop of drops) {
      drop.y += drop.speed * delta;
      if (drop.y - drop.length > height) { drop.y = -drop.length; drop.x = random(0, width); }
      const color = drop.warm ? '215,131,114' : '113,144,159';
      const gradient = context.createLinearGradient(0, drop.y - drop.length, 0, drop.y);
      gradient.addColorStop(0, `rgba(${color},0)`);
      gradient.addColorStop(1, `rgba(${color},${drop.alpha})`);
      context.strokeStyle = gradient;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(drop.x, drop.y - drop.length);
      context.lineTo(drop.x, drop.y);
      context.stroke();
    }
  }
  function tick(time) {
    frame = 0;
    if (!visible || document.hidden || reducedMotion.matches) return;
    const delta = previous ? Math.min((time - previous) / 1000, .05) : 0;
    previous = time;
    draw(delta);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    if (visible && !document.hidden && !reducedMotion.matches) frame = requestAnimationFrame(tick);
    else draw(0);
  }
  resize();
  sync();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
  }
}
