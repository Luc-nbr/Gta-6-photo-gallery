"use client";

export default function ErrorPage() {
  return (
    <main className="wrap notice">
      <h1>De foto’s laden niet</h1>
      <p>De verbinding met de database lukt even niet. Probeer het zo nog eens.</p>
      <button type="button" className="button" onClick={() => window.location.reload()}>
        Opnieuw proberen
      </button>
    </main>
  );
}
