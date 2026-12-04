const rainLayerSettings = [
  { divisor: 16, minimum: 36, maximum: 100, length: [6, 12], speed: [.6, 1.2], width: .55, color: "rgba(220, 227, 226, .025)" },
  { divisor: 20, minimum: 32, maximum: 80, length: [11, 19], speed: [1.1, 2], width: .85, color: "rgba(220, 227, 226, .075)", splash: true },
  { divisor: 25, minimum: 24, maximum: 60, length: [17, 29], speed: [1.9, 3.4], width: 1.2, tapered: true, splash: true }
];

export function initHeroAmbient(hero, getLightProgress) {
  const rainCanvas = document.querySelector("#digital-rain");
  if (!hero || !rainCanvas) return () => {};

  const rainContext = rainCanvas.getContext("2d");
  if (!rainContext) return () => {};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let rainLayers = [];
  let rainSplashes = [];
  let rainRipples = [];
  let rainWidth = 0;
  let rainHeight = 0;
  let rainFrame = 0;
  let lastRainTime = 0;
  let heroVisible = hero.getBoundingClientRect().bottom > 0 && hero.getBoundingClientRect().top < window.innerHeight;
  const cursorPosition = { x: 0, y: 0, active: false };

  function canAnimateRain() {
    return heroVisible && !document.hidden && !reducedMotion.matches;
  }

  function requestRainFrame() {
    if (rainFrame !== 0 || !canAnimateRain()) return;
    rainFrame = window.requestAnimationFrame(animateRain);
  }

  function setHeroVisibility(isVisible) {
    heroVisible = isVisible;
    if (heroVisible) {
      requestRainFrame();
    } else {
      cursorPosition.active = false;
      rainSplashes = [];
      rainRipples = [];
      if (rainFrame !== 0) {
        window.cancelAnimationFrame(rainFrame);
        rainFrame = 0;
        lastRainTime = 0;
      }
    }
  }

  function spawnRainSplash(x, y) {
    const count = 1 + Math.floor(Math.random() * 2);
    for (let index = 0; index < count; index += 1) {
      const lifetime = .36 + Math.random() * .25;
      rainSplashes.push({
        x,
        y,
        vx: (Math.random() - .5) * 1.6,
        vy: -.55 - Math.random() * 1.3,
        radius: .45 + Math.random() * .65,
        life: lifetime,
        maxLife: lifetime
      });
    }
  }

  function spawnRainRipple(x, y) {
    if (Math.random() > .12) return;
    const lifetime = .7 + Math.random() * .35;
    rainRipples.push({
      x,
      y: Math.min(y, rainHeight - 2),
      radius: .2,
      maxRadius: 2 + Math.random() * 3,
      life: lifetime,
      maxLife: lifetime
    });
  }

  function deflectDrop(drop, delta) {
    if (!cursorPosition.active) return;
    const dx = drop.x - cursorPosition.x;
    const dy = drop.y - cursorPosition.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0 || distance >= 120) return;

    const force = (1 - distance / 120) * .45 * delta;
    drop.x += dx / distance * force;
    drop.y += dy / distance * force * .65;
  }

  function resizeRain() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    rainWidth = hero.clientWidth;
    rainHeight = hero.clientHeight;
    rainCanvas.width = Math.max(1, Math.round(rainWidth * ratio));
    rainCanvas.height = Math.max(1, Math.round(rainHeight * ratio));
    rainContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    rainContext.lineCap = "round";

    rainLayers = rainLayerSettings.map((settings) => {
      const count = Math.max(settings.minimum, Math.min(settings.maximum, Math.round(rainWidth / settings.divisor)));
      return {
        ...settings,
        drops: Array.from({ length: count }, () => ({
          x: Math.random() * rainWidth,
          y: Math.random() * rainHeight,
          length: settings.length[0] + Math.random() * (settings.length[1] - settings.length[0]),
          speed: settings.speed[0] + Math.random() * (settings.speed[1] - settings.speed[0])
        }))
      };
    });
    rainSplashes = [];
    rainRipples = [];
    drawRain(false);
    requestRainFrame();
  }

  function drawRain(advance, timestamp = performance.now()) {
    rainContext.clearRect(0, 0, rainWidth, rainHeight);
    const delta = advance && lastRainTime !== 0 ? Math.min(2, (timestamp - lastRainTime) / 16.67) : 1;
    lastRainTime = timestamp;
    const windAngle = 17 + Math.sin(timestamp * .001) * 7;
    const windSlope = Math.tan(windAngle * Math.PI / 180);
    const rainBottom = rainHeight;

    rainLayers.forEach((layer) => {
      rainContext.lineWidth = layer.width;
      if (!layer.tapered) {
        rainContext.strokeStyle = layer.color;
        rainContext.beginPath();
      }

      layer.drops.forEach((drop) => {
        if (advance) {
          const speed = drop.speed * delta * (0.65 + (1 - getLightProgress()) * 0.35);
          drop.y += speed;
          drop.x += speed * windSlope;
          deflectDrop(drop, delta);
          if (drop.y + drop.length >= rainBottom) {
            if (layer.splash) {
              const impactX = drop.x + drop.length * windSlope;
              spawnRainSplash(impactX, rainBottom);
              spawnRainRipple(impactX, rainBottom);
            }
            drop.y = -drop.length;
            drop.x = Math.random() * rainWidth;
            return;
          }
          if (drop.x - drop.length * windSlope > rainWidth) {
            drop.x = -drop.length * windSlope;
            drop.y = Math.random() * Math.max(1, rainBottom);
          }
        }

        const endX = drop.x + drop.length * windSlope;
        const endY = drop.y + drop.length;
        if (layer.tapered) {
          const streak = rainContext.createLinearGradient(drop.x, drop.y, endX, endY);
          streak.addColorStop(0, "rgba(220, 227, 226, 0)");
          streak.addColorStop(.72, "rgba(220, 227, 226, .06)");
          streak.addColorStop(1, "rgba(220, 227, 226, .16)");
          rainContext.strokeStyle = streak;
          rainContext.beginPath();
          rainContext.moveTo(drop.x, drop.y);
          rainContext.lineTo(endX, endY);
          rainContext.stroke();
        } else {
          rainContext.moveTo(drop.x, drop.y);
          rainContext.lineTo(endX, endY);
        }
      });
      if (!layer.tapered) rainContext.stroke();
    });

    for (let index = rainRipples.length - 1; index >= 0; index -= 1) {
      const ripple = rainRipples[index];
      if (advance) {
        ripple.life -= delta / 60;
        ripple.radius = ripple.maxRadius * (1 - ripple.life / ripple.maxLife);
        if (ripple.life <= 0) {
          rainRipples.splice(index, 1);
          continue;
        }
      }
      rainContext.globalAlpha = ripple.life / ripple.maxLife * .25;
      rainContext.strokeStyle = "#dce3e2";
      rainContext.lineWidth = .6;
      rainContext.beginPath();
      rainContext.ellipse(ripple.x, ripple.y, Math.max(.2, ripple.radius * 1.5), Math.max(.25, ripple.radius * .32), 0, 0, Math.PI * 2);
      rainContext.stroke();
    }

    for (let index = rainSplashes.length - 1; index >= 0; index -= 1) {
      const splash = rainSplashes[index];
      if (advance) {
        splash.x += splash.vx * delta;
        splash.y += splash.vy * delta;
        splash.vy += .08 * delta;
        splash.life -= delta / 60;
        if (splash.life <= 0) {
          rainSplashes.splice(index, 1);
          continue;
        }
      }
      rainContext.globalAlpha = splash.life / splash.maxLife;
      rainContext.fillStyle = "rgba(220, 227, 226, .25)";
      rainContext.beginPath();
      rainContext.arc(splash.x, splash.y, splash.radius, 0, Math.PI * 2);
      rainContext.fill();
    }
    rainContext.globalAlpha = 1;
  }

  function animateRain(timestamp) {
    rainFrame = 0;
    if (!canAnimateRain()) return;
    drawRain(true, timestamp);
    if (canAnimateRain()) rainFrame = window.requestAnimationFrame(animateRain);
  }

  if ("IntersectionObserver" in window) {
    const heroObserver = new IntersectionObserver(([entry]) => {
      setHeroVisibility(entry.isIntersecting);
    });
    heroObserver.observe(hero);
  } else {
    window.addEventListener("scroll", () => {
      const bounds = hero.getBoundingClientRect();
      setHeroVisibility(bounds.bottom > 0 && bounds.top < window.innerHeight);
    }, { passive: true });
  }

  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    const bounds = hero.getBoundingClientRect();
    cursorPosition.x = event.clientX - bounds.left;
    cursorPosition.y = event.clientY - bounds.top;
    cursorPosition.active = event.clientY >= bounds.top && event.clientY <= bounds.bottom;
  });
  hero.addEventListener("pointerleave", () => {
    cursorPosition.active = false;
  });

  window.addEventListener("resize", resizeRain);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && rainFrame !== 0) {
      window.cancelAnimationFrame(rainFrame);
      rainFrame = 0;
      lastRainTime = 0;
    } else {
      requestRainFrame();
    }
  });
  window.addEventListener("pagehide", () => {
    if (rainFrame !== 0) window.cancelAnimationFrame(rainFrame);
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && rainFrame !== 0) {
      window.cancelAnimationFrame(rainFrame);
      rainFrame = 0;
      lastRainTime = 0;
      drawRain(false);
    } else {
      requestRainFrame();
    }
  });

  resizeRain();
  return requestRainFrame;
}
