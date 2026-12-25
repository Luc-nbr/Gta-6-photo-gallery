"use client";

import { useState } from "react";

export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Geen toegang tot het klembord: het veld is met een klik al geselecteerd.
      setCopied(false);
    }
  }
  return (
    <div className="copy-field">
      <label>
        {label}
        <input readOnly value={value} onFocus={(event) => event.target.select()} />
      </label>
      <button type="button" className="text-button" onClick={copy}>
        {copied ? "Gekopieerd" : "Kopiëren"}
      </button>
    </div>
  );
}
