const themeZones = {
  hero: {
    background: [30, 38, 39],
    ink: [228, 234, 232],
    muted: [167, 180, 178]
  },
  heroShade: {
    background: [38, 48, 49],
    ink: [228, 234, 232],
    muted: [167, 180, 178]
  },
  paper: {
    background: [230, 228, 223],
    ink: [28, 27, 25],
    muted: [91, 84, 75]
  }
};

export function initThemeScroll(hero, requestRainFrame) {
  if (!hero || !document.body) return () => 0;

  const root = document.documentElement;
  const body = document.body;
  const themeSections = [
    { element: hero, theme: themeZones.hero },
    { element: document.querySelector("#about"), theme: themeZones.paper },
    { element: document.querySelector("#projects"), theme: themeZones.paper },
    { element: document.querySelector("#contact"), theme: themeZones.paper }
  ].filter(({ element }) => element);
  let activeTheme = null;
  let lightProgress = 0;
  let scrollFrame = 0;

  function setTheme(theme) {
    if (activeTheme === theme) return;
    activeTheme = theme;
    body.style.setProperty("--page-bg", theme.background.join(" "));
    body.style.setProperty("--page-ink", theme.ink.join(" "));
    body.style.setProperty("--page-muted", theme.muted.join(" "));
    body.style.setProperty("--page-line", theme.ink.join(" "));
  }

  function updateColorZone() {
    const documentBottom = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY >= documentBottom - 1) {
      setTheme(themeZones.paper);
      return;
    }

    const marker = window.innerHeight * 0.45;
    const activeSection = themeSections.find(({ element }) => {
      const bounds = element.getBoundingClientRect();
      return bounds.top <= marker && bounds.bottom > marker;
    });
    if (!activeSection) return;
    if (activeSection.element === hero && window.scrollY > hero.offsetHeight * 0.25) {
      setTheme(themeZones.heroShade);
      return;
    }
    setTheme(activeSection.theme);
  }

  function updateScrollState() {
    scrollFrame = 0;
    const transitionLength = Math.max(1, hero.offsetHeight * 0.9);
    lightProgress = Math.min(1, Math.max(0, window.scrollY / transitionLength));
    updateColorZone();
    root.style.setProperty("--rain-opacity", String(1 - lightProgress));
    requestRainFrame();
  }

  function queueScrollUpdate() {
    if (scrollFrame !== 0) return;
    scrollFrame = window.requestAnimationFrame(updateScrollState);
  }

  window.addEventListener("scroll", queueScrollUpdate, { passive: true });
  window.addEventListener("resize", queueScrollUpdate);
  window.addEventListener("pagehide", () => {
    if (scrollFrame !== 0) window.cancelAnimationFrame(scrollFrame);
  });
  queueScrollUpdate();

  return () => lightProgress;
}
