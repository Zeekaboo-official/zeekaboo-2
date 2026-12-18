"use client";
// Last resort when even the page frame (header, footer) could not be drawn, e.g. the shop data did not load.
export default function GlobalError({ reset }: { error: Error; reset(): void }) {
  return (
    <html lang="en">
      <head><title>Zeekaboo | Please try again</title></head>
      <body style={{ fontFamily: "Georgia, serif", color: "#1E1B18", textAlign: "center", padding: "14vh 20px", margin: 0, background: "#FBF9F6" }}>
        <p style={{ fontSize: 30, margin: "0 0 28px" }}>zeekaboo<span style={{ color: "#B23A5C" }}>.</span></p>
        <h1 style={{ fontWeight: 400 }}>The shop is taking a short break</h1>
        <p style={{ fontFamily: "system-ui, sans-serif", color: "#6E675E" }}>Sorry, we could not load the shop just now. Please try again in a moment.</p>
        <button type="button" onClick={() => reset()} style={{ marginTop: 16, padding: "12px 26px", borderRadius: 8, border: 0, background: "#1E1B18", color: "#fff", fontSize: 15, cursor: "pointer" }}>Try again</button>
      </body>
    </html>
  );
}
