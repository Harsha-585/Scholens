import React from "react";
import { ExternalLink, BookMarked } from "lucide-react";

export default function RelatedRefs({ refs }) {
  if (!refs || refs.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {refs.map((ref, i) => (
        <div key={i} style={{
          padding: "12px 14px",
          borderRadius: "var(--radius-md)",
          border: "0.5px solid var(--border)",
          background: "var(--bg-surface)",
        }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
            <BookMarked size={13} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 3 }}>
                {ref.title}
              </div>
              {(ref.authors || ref.year || ref.venue) && (
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6 }}>
                  {[ref.authors, ref.year, ref.venue].filter(Boolean).join(" · ")}
                </div>
              )}
              <div style={{
                fontSize: 12, color: "var(--text-secondary)",
                lineHeight: 1.6, marginBottom: ref.url ? 8 : 0,
              }}>
                {ref.relevance}
              </div>
              {ref.url && (
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    fontSize: 11, color: "var(--blue)",
                    textDecoration: "none",
                  }}
                >
                  <ExternalLink size={10} />
                  View paper
                </a>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
