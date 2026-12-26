export type Toast = { message: string; undo?: () => Promise<unknown> };

const NAME = "beheer-melding";

/** Een korte melding onderin beeld, eventueel met "Ongedaan maken". */
export function toast(detail: Toast) {
  window.dispatchEvent(new CustomEvent(NAME, { detail }));
}

export function onToast(show: (toast: Toast) => void) {
  const listen = (event: Event) => show((event as CustomEvent<Toast>).detail);
  window.addEventListener(NAME, listen);
  return () => window.removeEventListener(NAME, listen);
}
