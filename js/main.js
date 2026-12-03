import { initThemeScroll } from "./theme-scroll.js";
import { initHeroAmbient } from "./hero-ambient.js";
import { initReveals } from "./reveal.js";
import { initContactToast } from "./contact-toast.js";

export function main() {
  const hero = document.querySelector("#top");
  let requestRainFrame = () => {};
  const getLightProgress = initThemeScroll(hero, () => requestRainFrame());
  requestRainFrame = initHeroAmbient(hero, getLightProgress);
  initReveals();
  initContactToast();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", main, { once: true });
} else {
  main();
}
