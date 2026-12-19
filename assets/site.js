// Leave both sections readable if scripts are disabled.
const filters = document.querySelector('.filters');
if (filters) {
  const groups = Array.from(document.querySelectorAll('.collection'));
  const buttons = Array.from(filters.querySelectorAll('button'));
  const work = document.getElementById('work');
  const status = document.getElementById('status');
  function select(view) {
    for (const section of groups) section.hidden = view !== 'all' && section.id !== view;
    for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.view === view));
    const total = document.querySelectorAll('.collection:not([hidden]) .card').length;
    status.textContent = total + ' ' + (view === 'all' ? '' : view.toLowerCase() + ' ') + 'case studies shown';
  }
  function followHash() {
    const view = location.hash.slice(1);
    if (view === 'Academic' || view === 'Professional' || view === 'work') {
      select(view === 'work' ? 'all' : view);
      work.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  filters.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => {
    const view = button.dataset.view;
    const hash = '#' + (view === 'all' ? 'work' : view);
    if (location.hash !== hash) history.pushState(null, '', hash);
    select(view);
    work.scrollIntoView({block:'start',behavior:'instant'});
  }));
  window.addEventListener('hashchange',followHash);
  window.addEventListener('pageshow', event => { if (!event.persisted) followHash(); });
  followHash();
}
