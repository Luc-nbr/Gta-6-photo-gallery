"use client";

function setTheme(theme: string) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("thema", theme);
  } catch {
    // Zonder opslag geldt de keuze alleen voor deze pagina.
  }
}

/** Zeshoek van een diafragma, voor clip-path. */
function iris(x: number, y: number, radius: number, turn: number) {
  const points = Array.from({ length: 6 }, (_, i) => {
    const angle = turn + (i * Math.PI) / 3;
    return `${x + Math.cos(angle) * radius}px ${y + Math.sin(angle) * radius}px`;
  });
  return `polygon(${points.join(",")})`;
}

function toggle(button: HTMLElement) {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const next = dark ? "light" : "dark";
  if (
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    setTheme(next);
    return;
  }
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const reach =
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / Math.cos(Math.PI / 6);
  document
    .startViewTransition(() => setTheme(next))
    .ready.then(() =>
      root.animate(
        { clipPath: [iris(x, y, 0, 0), iris(x, y, reach, Math.PI / 3)] },
        {
          duration: 900,
          easing: "cubic-bezier(.6,0,.2,1)",
          pseudoElement: "::view-transition-new(root)",
        },
      ),
    )
    // Snel nogmaals klikken breekt de vorige overgang af; het thema klopt dan al.
    .catch(() => {});
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label="Wissel tussen licht en donker"
      onClick={(event) => toggle(event.currentTarget)}
    >
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" aria-hidden>
        <circle cx="12" cy="12" r="10" />
        {[0, 60, 120, 180, 240, 300].map((turn) => (
          <path key={turn} d="M9.11 7H20.66" transform={`rotate(${turn} 12 12)`} />
        ))}
      </svg>
    </button>
  );
}
