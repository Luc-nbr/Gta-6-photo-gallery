"use client";

/** Tekst waarvan elke letter opspringt als de muis erlangs gaat. */
export function Letters({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="letters" aria-hidden>
        {text.split(" ").map((word, index) => (
          <span key={index} className="word">
            {Array.from(word, (letter, position) => (
              <span
                key={position}
                onPointerEnter={(event) => event.currentTarget.classList.add("hop")}
                onAnimationEnd={(event) => event.currentTarget.classList.remove("hop")}
              >
                {letter}
              </span>
            ))}
          </span>
        ))}
      </span>
    </>
  );
}
