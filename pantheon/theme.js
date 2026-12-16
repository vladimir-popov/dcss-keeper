(() => {
  const key = 'dcss-gods-theme';
  const root = document.documentElement;
  try {
    if (localStorage.getItem(key) === 'dark') root.dataset.theme = 'dark';
  } catch {
    // The current page still supports switching when browser storage is unavailable.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    const updateButton = () => {
      button.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    };
    updateButton();
    button.hidden = false;
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      updateButton();
      try {
        localStorage.setItem(key, root.dataset.theme);
      } catch {
        // Theme stays applied until navigation even without storage.
      }
    });
  });
})();
