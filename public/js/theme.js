/*
 * theme.js — light / dark theme.
 *
 * Loaded in <head> (not at the end of <body>), so the theme is set before the
 * page is drawn and a dark-theme user never sees a white flash.
 * The choice is remembered in localStorage; until the user picks one, the
 * system setting (prefers-color-scheme) decides.
 * Every button with [data-theme-toggle] switches the theme.
 */
(() => {
  const KEY = 'crewdo_theme';
  const root = document.documentElement;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function preferred() {
    return localStorage.getItem(KEY) || (systemDark.matches ? 'dark' : 'light');
  }

  function apply(theme) {
    root.setAttribute('data-bs-theme', theme);
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      button.setAttribute('aria-pressed', String(theme === 'dark'));
    });
  }

  apply(preferred());

  // Follow the system setting live, unless the user has chosen a theme
  systemDark.addEventListener('change', () => {
    if (!localStorage.getItem(KEY)) apply(preferred());
  });

  document.addEventListener('DOMContentLoaded', () => {
    apply(preferred()); // the buttons exist now: set their aria-pressed
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const next = root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
        localStorage.setItem(KEY, next);
        apply(next);
      });
    });
  });
})();
