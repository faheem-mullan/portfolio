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
    const count = Math.min(460, Math.max(180, Math.round(width / 3)));
    drops = Array.from({ length: count }, () => ({
      x: random(-width * .2, width * 1.2), y: random(0, height),
      length: random(24, 110), speed: random(150, 480),
      alpha: random(.12, .48), warm: Math.random() < .035,
      thickness: random(.5, 1.4)
    }));
    draw(0);
  }
  let windTime = 0;
  function draw(delta) {
    windTime += delta;
    context.clearRect(0, 0, width, height);
    const wind = .3 + Math.sin(windTime * .7) * .09 + Math.sin(windTime * .22) * .07;
    for (const drop of drops) {
      drop.y += drop.speed * delta;
      drop.x -= drop.speed * wind * delta;
      if (drop.y - drop.length > height || drop.x < -drop.length) {
        drop.y = -random(10, height * .15);
        drop.x = random(0, width * 1.3);
      }
      const color = drop.warm ? '215,131,114' : '113,144,159';
      context.strokeStyle = `rgba(${color},${drop.alpha})`;
      context.lineWidth = drop.thickness;
      context.beginPath();
      context.moveTo(drop.x + drop.length * wind, drop.y - drop.length);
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

// Motion is an enhancement: all content remains readable without JavaScript.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const targets = document.querySelectorAll('.about h2, .about-text p, .projects-heading, .project-card, .footer-top, .footer-links');
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reducedMotion.matches) {
        entry.target.classList.add('has-entered');
        entry.target.animate([
          { opacity: .1, transform: 'translateY(52px) scale(.97)' },
          { opacity: 1, transform: 'translateY(-4px) scale(1.005)', offset: .75 },
          { opacity: 1, transform: 'translateY(0) scale(1)' }
        ], { duration: 1050, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      }
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  targets.forEach((target) => observer.observe(target));
}

const heroContent = document.querySelector('.hero-content');
let scrollFrame = 0;
function updateScrollMotion() {
  scrollFrame = 0;
  if (!hero || !heroContent) return;
  if (reducedMotion.matches) {
    heroContent.style.transform = '';
    heroContent.style.opacity = '';
    return;
  }
  const progress = Math.min(1, Math.max(0, window.scrollY / hero.offsetHeight));
  heroContent.style.transform = `translate3d(0, ${progress * -90}px, 0)`;
  heroContent.style.opacity = String(1 - progress * .65);
}
function queueScrollMotion() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollMotion);
}
window.addEventListener('scroll', queueScrollMotion, { passive: true });
reducedMotion.addEventListener('change', queueScrollMotion);
