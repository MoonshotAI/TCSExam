export function mountNewsScroll(root) {
  if (!root) return;
  const viewport = root.querySelector('.timeline-window');
  const columns = viewport.firstElementChild;
  const picker = root.querySelector('.timeline-picker');
  const nav = root.querySelector('.timeline-nav');
  const [earlier, later] = nav.querySelectorAll('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    const extent = columns.offsetWidth - viewport.clientWidth;
    const overflow = !picker.clientWidth && extent > 1;
    viewport.toggleAttribute('data-overflow', overflow);
    viewport.toggleAttribute('data-fits', !overflow);
    viewport.tabIndex = overflow ? 0 : -1;
    nav.hidden = !overflow;
    earlier.setAttribute('aria-disabled', String(-viewport.scrollLeft >= extent - 1));
    later.setAttribute('aria-disabled', String(viewport.scrollLeft >= -1));
  }
  function step(direction) {
    const width = columns.querySelector('.timeline-day').getBoundingClientRect().width;
    const target = (Math.round(viewport.scrollLeft / width) + direction) * width;
    viewport.scrollTo({left: target, behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  nav.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (button && button.getAttribute('aria-disabled') !== 'true') step(Number(button.dataset.step));
  });
  viewport.addEventListener('keydown', e => {
    if (e.target !== viewport || nav.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') step(e.key === 'ArrowLeft' ? -1 : 1);
    else if (e.key === 'Home' || e.key === 'End') viewport.scrollLeft = e.key === 'End' ? 0 : -viewport.scrollWidth;
    else return;
    e.preventDefault();
  });
  function reveal(input) {
    const tab = input?.closest('.timeline-tab');
    if (!picker.clientWidth || !tab) return;
    const box = tab.getBoundingClientRect(), clip = picker.getBoundingClientRect();
    picker.scrollLeft += box.left < clip.left ? box.left - clip.left : Math.max(0, box.right - clip.right);
  }
  picker.addEventListener('change', e => reveal(e.target));
  picker.addEventListener('focusin', e => reveal(e.target));
  let lastPickerWidth = 0;
  const observer = new ResizeObserver(() => {
    update();
    if (picker.clientWidth !== lastPickerWidth) {
      lastPickerWidth = picker.clientWidth;
      reveal(picker.querySelector(':checked'));
    }
  });
  observer.observe(root);
  viewport.addEventListener('scroll', update, {passive:true});
  update();
}
