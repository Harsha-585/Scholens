import React from "react";
import { CheckCircle, XCircle } from "lucide-react";

const CHECKLIST_LABELS = {
  has_abstract:        "Abstract",
  has_introduction:    "Introduction",
  has_related_work:    "Related Work",
  has_methodology:     "Methodology",
  has_experiments:     "Experiments / Evaluation",
  has_results:         "Results & Analysis",
  has_conclusion:      "Conclusion",
  has_references:      "References",
  has_limitations:     "Limitations",
  has_reproducibility: "Reproducibility Statement",
};

export default function Checklist({ checklist }) {
  if (!checklist) return null;

  const items = Object.entries(CHECKLIST_LABELS);
  const present = items.filter(([k]) => checklist[k]).length;
  const total = items.length;

  return (
    <div>
      <div style={{
        display: "flex", justifyContent: "space-between",
        alignItems: "center", marginBottom: 12,
      }}>
        <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          {present}/{total} sections detected
        </span>
        <span style={{
          fontSize: 11, fontWeight: 600, padding: "3px 8px",
          borderRadius: 99,
          background: present >= 8 ? "rgba(22,163,74,0.1)" : "rgba(217,119,6,0.1)",
          color: present >= 8 ? "#15803d" : "#92400e",
        }}>
          {Math.round((present / total) * 100)}% complete
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {items.map(([key, label]) => {
          const present = checklist[key];
          return (
            <div key={key} style={{
              display: "flex", alignItems: "center", gap: 7,
              fontSize: 12,
              color: present ? "var(--text-primary)" : "var(--text-muted)",
            }}>
              {present
                ? <CheckCircle size={13} color="#16a34a" style={{ flexShrink: 0 }} />
                : <XCircle size={13} color="#dc2626" style={{ flexShrink: 0 }} />
              }
              {label}
            </div>
          );
        })}
      </div>
    </div>
  );
}
