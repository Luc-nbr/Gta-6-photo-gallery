"use client";

import { useEffect, useRef } from "react";

export function Modal({
  title,
  dirty = false,
  onClose,
  children,
}: {
  title: string;
  /** Vraagt eerst of de wijzigingen weg mogen. */
  dirty?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  function close() {
    if (!dirty || window.confirm("Je wijzigingen zijn nog niet opgeslagen. Toch sluiten?")) {
      onClose();
    }
  }
  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Zelf afhandelen: de browser sluit anders bij de tweede keer zonder te vragen.
        event.preventDefault();
        close();
      }}
      onCancel={(event) => {
        // Een bestandskiezer in het venster stuurt ook "cancel".
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button type="button" className="text-button" onClick={close}>
          Sluiten
        </button>
      </div>
      {children}
    </dialog>
  );
}
