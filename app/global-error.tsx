"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "3rem", maxWidth: 560 }}>
        <h1>Habari Mali unavailable</h1>
        <p>A critical error occurred. Please try again.</p>
        {error.digest ? <p style={{ fontSize: 12, opacity: 0.6 }}>Ref: {error.digest}</p> : null}
        <button type="button" onClick={reset} style={{ marginTop: 16, padding: "8px 16px" }}>
          Reload
        </button>
      </body>
    </html>
  );
}
