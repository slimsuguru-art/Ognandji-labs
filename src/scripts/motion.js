// Controls decorative motion only. Form and navigation handlers remain independent.
const root = document.documentElement;
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const toggles = [...document.querySelectorAll('[data-motion-toggle]')];
let paused = false;
let refreshFallback = () => {};

function updateMotion() {
  root.classList.toggle('motion-paused', paused);
  root.classList.toggle('motion-suspended', document.hidden);
  toggles.forEach(button => {
    button.hidden = preference.matches;
    button.setAttribute('aria-pressed', String(paused));
  });
  refreshFallback();
}

toggles.forEach(button => button.addEventListener('click', () => {
  paused = !paused;
  updateMotion();
}));
preference.addEventListener('change', updateMotion);
document.addEventListener('visibilitychange', updateMotion);

const visuals = [...document.querySelectorAll('.hero-art, .service-visual, .approach-visual, .about-graphic, .contact-art, [data-motion-visual]')];
// Pause controls apply to every scope, including browsers without an observer.
visuals.forEach(visual => visual.setAttribute('data-motion-scope', ''));

if (typeof window.IntersectionObserver === 'function') {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.toggleAttribute('data-motion-visible', entry.isIntersecting));
  });
  visuals.forEach(visual => observer.observe(visual));
} else {
  let pendingFrame = 0;
  const measureVisibility = () => {
    pendingFrame = 0;
    if (document.hidden || paused || preference.matches) return;
    const height = root.clientHeight;
    const width = root.clientWidth;
    const bounds = visuals.map(visual => visual.getBoundingClientRect());
    visuals.forEach((visual, i) => {
      const rect = bounds[i];
      visual.toggleAttribute('data-motion-visible',
        rect.bottom > 0 && rect.top < height && rect.right > 0 && rect.left < width);
    });
  };
  refreshFallback = () => {
    if (document.hidden || paused || preference.matches) {
      if (pendingFrame) cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
    } else if (!pendingFrame) {
      pendingFrame = requestAnimationFrame(measureVisibility);
    }
  };
  window.addEventListener('scroll', refreshFallback, { passive: true });
  window.addEventListener('resize', refreshFallback, { passive: true });
}
updateMotion();
root.classList.add('motion-ready');
