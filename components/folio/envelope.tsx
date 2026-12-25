/** De verzegelde envelop waar GTA 6 in zit. */
export function Envelope({ open = false }: { open?: boolean }) {
  return (
    <span className="envelope" data-open={open || undefined} aria-hidden>
      <span className="envelope-back" />
      <span className="envelope-letter" />
      <span className="envelope-front" />
      <span className="envelope-sides" />
      <span className="envelope-flap" />
      <span className="envelope-seal">18+</span>
    </span>
  );
}
