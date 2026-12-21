// The static page contains all projects and links, even without JavaScript.
const bar = document.querySelector('.bar');
if (bar) {
  const button = bar.querySelector('.navtoggle');
  const menu = bar.querySelector('nav');
  const compact = matchMedia('(max-width: 860px)');
  function setMenu(expanded) {
    button.hidden = !compact.matches;
    menu.hidden = compact.matches && !expanded;
    button.setAttribute('aria-expanded', String(expanded));
  }
  setMenu(false);
  compact.addEventListener('change', () => setMenu(false));
  button.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('click', event => {
    if (!button.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!bar.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && compact.matches && !menu.hidden) {
      setMenu(false);
      button.focus();
    }
  });
}

const filters = document.querySelector('.filters');
if (filters) {
  const section = document.querySelector('#projects');
  const options = [...filters.querySelectorAll('a')];
  const cards = [...document.querySelectorAll('[data-group]')];
  const status = document.getElementById('status');
  const allLink = section.querySelector('.allcases');
  const studies = section.querySelector('.studies');
  const valid = new Set(options.map(link => link.dataset.view));
  function display(view) {
    for (const card of cards) {
      const match = view === 'projects'
        ? card.hasAttribute('data-highlight') || card.dataset.group === 'Social'
        : view === 'work' || card.dataset.group === view;
      card.hidden = !match;
    }
    for (const link of options) {
      if (link.dataset.view === view) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    document.getElementById('work').hidden = view === 'Social';
    studies.hidden = !['Academic','work'].includes(view);
    allLink.hidden = view === 'work' || view === 'Social';
    section.querySelector('.groupfoot').hidden = studies.hidden && allLink.hidden;
    section.classList.toggle('media-only', view === 'Social');
    status.textContent = view === 'projects' ? 'Four highlighted cases and one independent media project' :
      cards.filter(c => !c.hidden).length + (view === 'Social' ? ' project shown' : ' projects shown');
  }
  function followHash() {
    const fragment = location.hash.slice(1);
    // Keep links to the former two-case filter working.
    const view = fragment === 'Simulation' ? 'Professional' : fragment;
    if (valid.has(view)) {
      display(view);
      section.scrollIntoView({block:'start',behavior:'instant'});
    } else {
      display('projects');
      // Keep anchors below the catalogue in view when its size changes.
      if (['education','skills','contact'].includes(view)) {
        document.getElementById(view).scrollIntoView({block:'start',behavior:'instant'});
      }
    }
  }
  filters.hidden = false;
  window.addEventListener('hashchange', followHash);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hash !== location.hash || !valid.has(link.hash.slice(1)) ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    followHash();
  });
  followHash();
}
const printCV = document.querySelector('[data-print]');
if (printCV) {
  printCV.hidden = false;
  printCV.addEventListener('click', () => window.print());
}

// Keep the main navigation in sync with the visible section, including filtered views.
if (bar && filters) {
  const links = Array.from(bar.querySelectorAll('nav a[href^="#"]'));
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let current = null;
  let pending = false;
  function showSection() {
    pending = false;
    const edge = bar.offsetHeight + Math.min(innerHeight * .25, 160);
    let next = null;
    sections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= edge) next = links[index];
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) next = links[links.length - 1];
    if (next === current) return;
    if (current) current.removeAttribute('aria-current');
    if (next) next.setAttribute('aria-current', 'location');
    current = next;
  }
  function scheduleSection() {
    if (!pending) requestAnimationFrame(showSection);
    pending = true;
  }
  addEventListener('scroll', scheduleSection, {passive:true});
  addEventListener('resize', scheduleSection);
  addEventListener('hashchange', scheduleSection);
  addEventListener('pageshow', scheduleSection);
  showSection();
}
