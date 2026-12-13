import { formatWhen } from "@/components/ui/money";

export type JournalEvent = {
  id: string;
  title: string;
  detail: string;
  created_at: string;
  actor: string;
};

export function CaseJournal({
  events,
  nextAction,
  nextActionAt,
}: {
  events: JournalEvent[];
  nextAction?: string | null;
  nextActionAt?: string | null;
}) {
  return (
    <div>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 16 }}>
        {events.map((event) => (
          <li key={event.id} style={{ display: "grid", gridTemplateColumns: "88px 1fr", gap: 16 }}>
            <time className="type-caption" style={{ color: "var(--muted)" }} dateTime={event.created_at}>
              {formatWhen(event.created_at)}
            </time>
            <div>
              <p className="type-h4" style={{ margin: 0 }}>
                {event.title}
              </p>
              <p className="type-body-md" style={{ margin: "4px 0 0", color: "var(--muted)" }}>
                {event.detail}
              </p>
              <p className="type-caption" style={{ margin: "4px 0 0", color: "var(--muted)" }}>
                {event.actor}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {nextAction ? (
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--line-divider)" }}>
          <p className="type-overline" style={{ margin: 0, color: "var(--muted)" }}>
            Next scheduled action
          </p>
          <p className="type-h4" style={{ margin: "8px 0 0" }}>
            {nextAction}
          </p>
          {nextActionAt ? (
            <p className="type-caption" style={{ margin: "4px 0 0", color: "var(--muted)" }}>
              {formatWhen(nextActionAt)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
