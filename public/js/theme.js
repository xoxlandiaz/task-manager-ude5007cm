/*
 * theme.js — light / dark theme.
 *
 * Loaded in <head> (not at the end of <body>), so the theme is set before the
 * page is drawn and a dark-theme user never sees a white flash.
 * The choice is remembered in localStorage; until the user picks one, the
 * system setting (prefers-color-scheme) decides.
 * Every button with [data-theme-toggle] switches the theme.
 * If the browser blocks localStorage, the theme still switches; it is just
 * not remembered.
 */
(() => {
  const KEY = 'crewdo_theme';
  const root = document.documentElement;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function stored() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }

  function preferred() {
    return stored() || (systemDark.matches ? 'dark' : 'light');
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
    if (!stored()) apply(preferred());
  });

  document.addEventListener('DOMContentLoaded', () => {
    apply(preferred()); // the buttons exist now: set their aria-pressed
    document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const next = root.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
        apply(next);
        try {
          localStorage.setItem(KEY, next);
        } catch {
          // storage blocked: keep the theme for this page only
        }
      });
    });
  });
})();
