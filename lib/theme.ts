/** Welk thema nu te zien is: de eigen keuze, of anders die van het apparaat. */
export const isDark = () =>
  document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
