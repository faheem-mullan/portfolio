const hero = document.querySelector('.hero');
const canvas = document.querySelector('#digital-rain');
const context = canvas?.getContext('2d');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (hero && canvas && context) {
  let width = 0;
  let height = 0;
  // A few shared paint styles let us draw the storm in batches instead of
  // changing canvas state and issuing a separate stroke for every drop.
  let rainLayers = [];
  let frame = 0;
  let previous = 0;
  let visible = true;

  const random = (min, max) => min + Math.random() * (max - min);
  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 1.75);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const count = Math.min(400, Math.max(140, Math.round(width / 3.4)));
    rainLayers = [
      { color: 'rgba(113,144,159,.14)', width: .7, drops: [] },
      { color: 'rgba(113,144,159,.26)', width: 1, drops: [] },
      { color: 'rgba(113,144,159,.42)', width: 1.3, drops: [] },
      { color: 'rgba(215,131,114,.27)', width: 1, drops: [] }
    ];
    for (let i = 0; i < count; i += 1) {
      const layer = rainLayers[Math.random() < .035 ? 3 : Math.floor(Math.random() * 3)];
      layer.drops.push({
        x: random(-width * .2, width * 1.2), y: random(0, height),
        length: random(24, 110), speed: random(150, 450)
      });
    }
    draw(0);
  }
  let windTime = 0;
  function draw(delta) {
    windTime += delta;
    context.clearRect(0, 0, width, height);
    const wind = .3 + Math.sin(windTime * .7) * .09 + Math.sin(windTime * .22) * .07;
    for (const layer of rainLayers) {
      context.strokeStyle = layer.color;
      context.lineWidth = layer.width;
      context.beginPath();
      for (const drop of layer.drops) {
        drop.y += drop.speed * delta;
        drop.x -= drop.speed * wind * delta;
        if (drop.y - drop.length > height || drop.x < -drop.length) {
          drop.y = -random(10, height * .15);
          drop.x = random(0, width * 1.3);
        }
        context.moveTo(drop.x + drop.length * wind, drop.y - drop.length);
        context.lineTo(drop.x, drop.y);
      }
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

// Keep each heading's accessible name intact while giving its letters a playful baseline.
const wobbleHeadings = document.querySelectorAll('#about-title, #projects-title');
for (const heading of wobbleHeadings) {
  const originalNodes = Array.from(heading.childNodes);
  const label = originalNodes.map((node) => node.nodeName === 'BR' ? ' ' : node.textContent).join('').replace(/\s+/g, ' ').trim();
  const fragment = document.createDocumentFragment();
  let letterIndex = 0;
  for (const node of originalNodes) {
    if (node.nodeName === 'BR') {
      const lineBreak = document.createElement('br');
      lineBreak.setAttribute('aria-hidden', 'true');
      fragment.append(lineBreak);
      continue;
    }
    if (node.nodeType !== Node.TEXT_NODE) continue;
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { fragment.append(document.createTextNode(part)); continue; }
      const word = document.createElement('span');
      word.className = 'wobble-word';
      word.setAttribute('aria-hidden', 'true');
      for (const character of part) {
        const letter = document.createElement('span');
        letter.className = 'wobble-letter';
        letter.textContent = character;
        letter.style.setProperty('--letter-index', String(letterIndex));
        letter.style.setProperty('--lift', `${[-2, 2, -1, 3, -3, 1][letterIndex % 6]}px`);
        letter.style.setProperty('--tilt', `${[-3, 2, 1, -2, 3, -1][letterIndex % 6]}deg`);
        word.append(letter);
        letterIndex += 1;
      }
      fragment.append(word);
    }
  }
  heading.setAttribute('aria-label', label);
  heading.classList.add('wobble-heading');
  heading.replaceChildren(fragment);
}

const heroContent = document.querySelector('.hero-content');
const heroGrass = document.querySelector('.hero-grass');
// Read positions first, then write styles once per frame. The reveal is a
// direct function of scroll position, so it also reverses when scrolling up.
const scrollTargets = Array.from(document.querySelectorAll(
  '#about-title, .about-text p, #projects-title, .projects-heading p, .project-card, .footer-top, .footer-links'
), (element) => ({ element, offset: 0, progress: -1, letters: Array.from(element.querySelectorAll('.wobble-letter')) }));
const clamp01 = (value) => Math.min(1, Math.max(0, value));
let heroHeight = hero?.offsetHeight || 1;
let scrollFrame = 0;
let lastScrollProgress = -1;
function updateScrollMotion() {
  scrollFrame = 0;
  if (!hero || !heroContent) return;
  if (reducedMotion.matches) {
    lastScrollProgress = -1;
    heroContent.style.transform = '';
    heroContent.style.opacity = '';
    heroGrass?.style.removeProperty('--grass-bend');
    for (const item of scrollTargets) {
      item.element.style.removeProperty('translate');
      item.element.style.removeProperty('opacity');
      item.element.style.removeProperty('--rule-progress');
      item.offset = 0;
      item.progress = -1;
      for (const letter of item.letters) {
        letter.style.removeProperty('--scroll-rise');
        letter.style.removeProperty('--scroll-alpha');
      }
    }
    return;
  }
  const progress = Math.min(1, Math.max(0, window.scrollY / heroHeight));
  const viewport = window.innerHeight;
  const measurements = scrollTargets.map((item) => ({
    item,
    top: item.element.getBoundingClientRect().top - item.offset
  }));
  if (progress !== lastScrollProgress) {
    lastScrollProgress = progress;
    heroContent.style.transform = `translate3d(0, ${progress * -90}px, 0)`;
    heroContent.style.opacity = String(1 - progress * .65);
    heroGrass?.style.setProperty('--grass-bend', `${Math.min(22, progress * 35)}deg`);
  }
  for (const { item, top } of measurements) {
    const reveal = clamp01((viewport * .98 - top) / (viewport * .42));
    if (reveal === item.progress) continue;
    item.progress = reveal;
    item.offset = (1 - reveal) * 20;
    item.element.style.translate = `0 ${item.offset}px`;
    item.element.style.opacity = item.letters.length ? '1' : String(.72 + reveal * .28);
    if (item.letters.length) {
      item.element.style.setProperty('--rule-progress', String(reveal));
      const last = Math.max(1, item.letters.length - 1);
      item.letters.forEach((letter, index) => {
        const letterProgress = clamp01((reveal - (index / last) * .2) / .8);
        letter.style.setProperty('--scroll-rise', `${(1 - letterProgress) * -18}px`);
        letter.style.setProperty('--scroll-alpha', String(.72 + letterProgress * .28));
      });
    }
  }
}
function queueScrollMotion() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollMotion);
}
window.addEventListener('scroll', queueScrollMotion, { passive: true });
window.addEventListener('resize', () => {
  heroHeight = hero?.offsetHeight || 1;
  queueScrollMotion();
}, { passive: true });
reducedMotion.addEventListener('change', queueScrollMotion);
queueScrollMotion();
