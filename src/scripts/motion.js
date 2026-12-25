// Controls decorative motion only. Form and navigation handlers remain independent.
const root = document.documentElement;
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const toggles = [...document.querySelectorAll('[data-motion-toggle]')];
let paused = false;

function updateMotion() {
  root.classList.toggle('motion-paused', paused);
  root.classList.toggle('motion-suspended', document.hidden);
  toggles.forEach(button => {
    button.hidden = preference.matches;
    button.setAttribute('aria-pressed', String(paused));
  });
}

toggles.forEach(button => button.addEventListener('click', () => {
  paused = !paused;
  updateMotion();
}));
preference.addEventListener('change', updateMotion);
document.addEventListener('visibilitychange', updateMotion);

const visuals = document.querySelectorAll('.hero-art, .service-visual, .approach-visual, .about-graphic, .contact-art, [data-motion-visual]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.toggleAttribute('data-motion-visible', entry.isIntersecting));
  });
  visuals.forEach(visual => {
    visual.setAttribute('data-motion-scope', '');
    observer.observe(visual);
  });
}
updateMotion();
root.classList.add('motion-ready');
