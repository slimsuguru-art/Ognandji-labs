const toggle = document.querySelector('.menu-toggle');
const links = document.querySelector('.nav-links');
const compact = window.matchMedia('(max-width: 860px)');

if (toggle && links) {
  let open = false;
  const update = (next, returnFocus = false) => {
    open = compact.matches && next;
    links.classList.toggle('open', open);
    links.inert = compact.matches && !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    if (returnFocus && compact.matches) toggle.focus();
  };

  toggle.addEventListener('click', () => update(!open));
  links.addEventListener('click', event => {
    if (event.target.closest('a') && open) update(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      update(false, true);
    }
  });
  document.addEventListener('click', event => {
    if (open && !links.contains(event.target) && !toggle.contains(event.target)) update(false);
  });
  compact.addEventListener('change', () => update(false));
  update(false);
}
