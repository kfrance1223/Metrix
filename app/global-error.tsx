// Replaces the root layout when it fails, so it can't rely on the theme or global CSS.

"use client";

export default function GlobalError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <html lang="en">
      <head>
        <title>MetriX couldn&apos;t be loaded</title>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "20vh 1rem", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.25rem" }}>MetriX couldn&apos;t be loaded</h1>
        <p>Check your connection and try again.</p>
        <button type="button" onClick={unstable_retry} style={{ padding: "0.5rem 1rem" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
