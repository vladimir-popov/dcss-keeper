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

    const menuButton = document.querySelector('.menu-toggle');
    const backdrop = document.querySelector('.menu-backdrop');
    const sidebar = document.querySelector('#site-sidebar');
    if (!menuButton || !backdrop || !sidebar) return;

    const closeMenu = () => {
      sidebar.classList.remove('is-open');
      document.body.classList.remove('menu-open');
      backdrop.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Открыть меню');
      menuButton.focus();
    };
    menuButton.addEventListener('click', () => {
      sidebar.classList.add('is-open');
      document.body.classList.add('menu-open');
      backdrop.hidden = false;
      menuButton.setAttribute('aria-expanded', 'true');
      menuButton.setAttribute('aria-label', 'Закрыть меню');
      sidebar.querySelector('a')?.focus();
    });
    backdrop.addEventListener('click', closeMenu);
    sidebar.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && sidebar.classList.contains('is-open')) closeMenu();
    });
  });
})();
