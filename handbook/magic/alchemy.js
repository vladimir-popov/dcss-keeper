(() => {
  const search = document.querySelector('#spell-search');
  const level = document.querySelector('#spell-level');
  const reset = document.querySelector('#filter-reset');
  const cards = [...document.querySelectorAll('.spell-card')];
  const count = document.querySelector('#spell-count');
  const groups = [...document.querySelectorAll('.spell-level')];
  const bands = [...document.querySelectorAll('.spell-band')];
  const validLevels = new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

  const readUrl = () => {
    const params = new URLSearchParams(location.search);
    search.value = params.get('q') || '';
    const requestedLevel = params.get('level');
    level.value = validLevels.has(requestedLevel) ? requestedLevel : 'all';
  };

  const writeUrl = () => {
    const url = new URL(location.href);
    url.searchParams.delete('q');
    url.searchParams.delete('level');
    if (search.value.trim()) url.searchParams.set('q', search.value.trim());
    if (level.value !== 'all') url.searchParams.set('level', level.value);
    history.replaceState(null, '', url);
  };

  const update = (syncUrl = true) => {
    const query = search.value.trim().toLocaleLowerCase('en');
    const selectedLevel = level.value;
    let visible = 0;
    for (const card of cards) {
      const show = (selectedLevel === 'all' || card.dataset.level === selectedLevel)
        && card.dataset.name.includes(query);
      card.hidden = !show;
      visible += Number(show);
    }
    for (const group of groups)
      group.hidden = !group.querySelector('.spell-card:not([hidden])');
    for (const band of bands)
      band.hidden = !band.querySelector('.spell-card:not([hidden])');

    count.textContent = `Показано ${visible} из ${cards.length} заклинаний`;
    const active = [];
    if (query) active.push(`название: «${search.value.trim()}»`);
    if (selectedLevel !== 'all') active.push(`уровень: ${selectedLevel}`);
    reset.hidden = active.length === 0;
    if (syncUrl) writeUrl();
  };

  readUrl();
  update(false);
  search.addEventListener('input', () => update());
  level.addEventListener('change', () => update());
  reset.addEventListener('click', () => {
    search.value = '';
    level.value = 'all';
    update();
    search.focus();
  });
  window.addEventListener('popstate', () => {
    readUrl();
    update(false);
  });
})();
