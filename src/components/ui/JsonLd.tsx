// Structured data for search engines (JSON-LD). "<" is escaped so the data can never end the script early.
export function JsonLd({ data }: { data?: Record<string, unknown>[] }) {
  if (!data || !data.length) return null;
  return <>{data.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />)}</>;
}
