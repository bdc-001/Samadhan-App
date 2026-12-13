export function EvidencePreview({
  items,
}: {
  items: { id: string; field: string; value: string; source_message_id: string; verification_status: string }[];
}) {
  if (items.length === 0) {
    return <p className="type-body-md" style={{ color: "var(--muted)" }}>No evidence has been attached to this case yet.</p>;
  }
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
      {items.map((item) => (
        <li key={item.id} style={{ minHeight: 56, border: "1px solid var(--line)", borderRadius: "var(--radius-md)", padding: "12px 16px", background: "var(--surface)" }}>
          <p className="type-label" style={{ margin: 0 }}>
            {item.field.replaceAll("_", " ")}
          </p>
          <p className="type-body-md" style={{ margin: "4px 0 0" }}>
            {item.value}
          </p>
          <p className="type-caption" style={{ margin: "4px 0 0", color: "var(--muted)" }}>
            Source {item.source_message_id} · {item.verification_status.replaceAll("_", " ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
