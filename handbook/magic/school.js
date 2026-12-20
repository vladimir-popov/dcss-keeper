(() => {
  const pages = {
    conjurations: 'conjurations.html',
    hexes: 'hexes.html',
    summonings: 'summonings.html',
    necromancy: 'necromancy.html',
    translocations: 'translocations.html',
    forgecraft: 'forgecraft.html',
    fire: 'fire.html',
    ice: 'ice.html',
    air: 'air.html',
    earth: 'earth.html',
    alchemy: 'alchemy.html',
  };
  const slug = new URLSearchParams(location.search).get('school');
  location.replace(pages[slug] || 'index.html');
})();
