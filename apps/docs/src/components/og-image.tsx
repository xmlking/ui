// The Open Graph card of every page, drawn by Takumi: flexbox and inline styles only.

const accent = "#a78bfa";
const muted = "#a1a1aa";

const tags = ["shadcn registry", "Vercel UI SDK", "TanStack"];

// Where the site is deployed, like xmlking.github.io/ui, from Astro's `site` and `base`.
const address = (() => {
  const url = new URL(import.meta.env.BASE_URL, import.meta.env.SITE);
  return `${url.host}${url.pathname}`.replace(/\/$/, "");
})();

/** Four squares, like the registry's suites fitting together. */
function Mark() {
  const square = (color: string) => (
    <div style={{ width: 20, height: 20, borderRadius: 5, backgroundColor: color }} />
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", gap: 6 }}>
        {square(accent)}
        {square("#fafafa")}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        {square("#fafafa")}
        {square("#52525b")}
      </div>
    </div>
  );
}

export function ogImage({
  title,
  description,
  section,
}: {
  title: string;
  description?: string;
  /** Shown above the title, like "Auth" for the auth pages. */
  section?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "64px 72px",
        color: "#fafafa",
        backgroundColor: "#09090b",
        backgroundImage:
          "radial-gradient(circle at 100% 0%, rgba(167,139,250,0.28), rgba(9,9,11,0) 55%)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Mark />
        <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-0.02em" }}>xmlking/ui</span>
        {section && (
          <span style={{ fontSize: 34, color: muted, display: "flex" }}>
            <span style={{ margin: "0 14px", color: "#52525b" }}>/</span>
            {section}
          </span>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 20 }}>
        <span
          style={{
            fontSize: title.length > 28 ? 68 : 84,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
          }}
        >
          {title}
        </span>
        {description && (
          <span style={{ fontSize: 34, color: muted, lineHeight: 1.35, maxWidth: 980 }}>
            {description}
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 44 }}>
        {tags.map((tag) => (
          <span
            key={tag}
            style={{
              fontSize: 24,
              color: "#d4d4d8",
              padding: "8px 18px",
              borderRadius: 999,
              border: "2px solid #27272a",
            }}
          >
            {tag}
          </span>
        ))}
        <span style={{ marginLeft: "auto", fontSize: 26, color: accent }}>{address}</span>
      </div>
    </div>
  );
}
