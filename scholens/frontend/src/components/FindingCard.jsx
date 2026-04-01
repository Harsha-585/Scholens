import React, { useState } from "react";
import { ChevronDown, MapPin, Lightbulb } from "lucide-react";

const SEVERITY_CONFIG = {
  critical: { color: "#dc2626", bg: "rgba(220,38,38,0.08)", label: "Critical" },
  major:    { color: "#d97706", bg: "rgba(217,119,6,0.08)", label: "Major" },
  minor:    { color: "#16a34a", bg: "rgba(22,163,74,0.08)", label: "Minor" },
};

const CATEGORY_CONFIG = {
  structure:    { bg: "#e6f1fb", color: "#1e40af", label: "Structure" },
  methodology:  { bg: "#f3e8ff", color: "#6b21a8", label: "Methodology" },
  literature:   { bg: "#dcfce7", color: "#15803d", label: "Literature" },
  clarity:      { bg: "#fef3c7", color: "#92400e", label: "Clarity" },
  contribution: { bg: "#ffedd5", color: "#9a3412", label: "Contribution" },
  ethics:       { bg: "#fce7f3", color: "#9d174d", label: "Ethics" },
};

export default function FindingCard({ finding, index }) {
  const [open, setOpen] = useState(index === 0);

  const sev = SEVERITY_CONFIG[finding.severity] || SEVERITY_CONFIG.minor;
  const cat = CATEGORY_CONFIG[finding.category] || CATEGORY_CONFIG.clarity;

  return (
    <div style={{
      borderRadius: "var(--radius-lg)",
      border: "0.5px solid var(--border)",
      overflow: "hidden",
      background: "var(--bg-surface)",
    }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10,
          padding: "12px 16px", background: "none", border: "none",
          cursor: "pointer", textAlign: "left",
        }}
      >
        {/* Severity dot */}
        <div style={{
          width: 8, height: 8, borderRadius: "50%",
          background: sev.color, flexShrink: 0,
        }} />

        {/* Category badge */}
        <span style={{
          fontSize: 10, fontWeight: 600, padding: "3px 8px",
          borderRadius: 6, textTransform: "uppercase", letterSpacing: "0.05em",
          background: cat.bg, color: cat.color, flexShrink: 0,
        }}>
          {cat.label}
        </span>

        {/* Severity badge */}
        <span style={{
          fontSize: 10, fontWeight: 600, padding: "3px 8px",
          borderRadius: 6, background: sev.bg, color: sev.color, flexShrink: 0,
        }}>
          {sev.label}
        </span>

        {/* Title */}
        <span style={{ fontSize: 13, fontWeight: 500, flex: 1, color: "var(--text-primary)" }}>
          {finding.title}
        </span>

        <ChevronDown
          size={14} color="var(--text-muted)"
          style={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}
        />
      </button>

      {open && (
        <div style={{
          padding: "0 16px 16px",
          borderTop: "0.5px solid var(--border)",
          paddingTop: 14,
        }}>
          {/* Location tag */}
          {finding.location && (
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 5,
              fontSize: 11, color: "var(--text-muted)",
              padding: "3px 8px", borderRadius: 6,
              background: "var(--bg-subtle)", marginBottom: 10,
            }}>
              <MapPin size={10} />
              {finding.location}
            </div>
          )}

          {/* Description */}
          <p style={{ fontSize: 13, lineHeight: 1.7, color: "var(--text-secondary)", marginBottom: 12 }}>
            {finding.description}
          </p>

          {/* Suggestion */}
          <div style={{
            padding: "12px 14px",
            borderRadius: "var(--radius-md)",
            background: "rgba(59,130,246,0.05)",
            borderLeft: "2.5px solid #3b82f6",
          }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              fontSize: 11, fontWeight: 600, color: "#1e40af",
              marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.04em",
            }}>
              <Lightbulb size={11} />
              Suggested fix
            </div>
            <p style={{ fontSize: 12, lineHeight: 1.7, color: "var(--text-secondary)" }}>
              {finding.suggestion}
            </p>
          </div>

          {/* Example */}
          {finding.example && (
            <div style={{
              marginTop: 10, padding: "10px 12px",
              borderRadius: "var(--radius-md)",
              background: "var(--bg-subtle)",
              border: "0.5px solid var(--border)",
              fontSize: 12, lineHeight: 1.7,
              color: "var(--text-secondary)",
              fontStyle: "italic",
            }}>
              <strong style={{ fontStyle: "normal", fontWeight: 500, color: "var(--text-primary)" }}>
                Example:{" "}
              </strong>
              {finding.example}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
