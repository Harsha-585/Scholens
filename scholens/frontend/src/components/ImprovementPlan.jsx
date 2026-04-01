import React, { useState } from "react";
import { ArrowUpCircle, Clock, Zap } from "lucide-react";

const EFFORT_COLOR = { Low: "#16a34a", Medium: "#d97706", High: "#dc2626" };
const IMPACT_COLOR = { Low: "#6b7280", Medium: "#3b82f6", High: "#7c3aed" };

export default function ImprovementPlan({ plan }) {
  const [showRoadmap, setShowRoadmap] = useState(false);

  if (!plan) return (
    <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
      Improvement plan could not be generated. Please re-run the analysis.
    </p>
  );

  return (
    <div>
      {plan.estimated_revision_time && (
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          fontSize: 12, padding: "5px 12px", borderRadius: 99,
          background: "var(--bg-subtle)", border: "0.5px solid var(--border)",
          marginBottom: 16,
        }}>
          <Clock size={12} color="var(--text-muted)" />
          Estimated revision time: <strong>{plan.estimated_revision_time}</strong>
        </div>
      )}

      {/* Priority actions */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        {(plan.priority_actions || []).map((action, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "flex-start", gap: 12,
            padding: "10px 14px",
            borderRadius: "var(--radius-md)",
            border: "0.5px solid var(--border)",
            background: "var(--bg-surface)",
          }}>
            <div style={{
              width: 22, height: 22, borderRadius: "50%",
              background: "var(--bg-hover)", flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, fontWeight: 600, color: "var(--text-muted)",
            }}>
              {action.priority || i + 1}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>
                {action.action}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {action.effort && (
                  <span style={{
                    fontSize: 10, fontWeight: 600, padding: "2px 7px",
                    borderRadius: 99,
                    background: `${EFFORT_COLOR[action.effort]}15`,
                    color: EFFORT_COLOR[action.effort],
                  }}>
                    Effort: {action.effort}
                  </span>
                )}
                {action.impact && (
                  <span style={{
                    fontSize: 10, fontWeight: 600, padding: "2px 7px",
                    borderRadius: 99,
                    background: `${IMPACT_COLOR[action.impact]}15`,
                    color: IMPACT_COLOR[action.impact],
                  }}>
                    Impact: {action.impact}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Roadmap toggle */}
      {plan.revision_roadmap && plan.revision_roadmap.length > 0 && (
        <>
          <button
            onClick={() => setShowRoadmap((s) => !s)}
            style={{
              fontSize: 12, color: "var(--blue)",
              background: "none", border: "none", cursor: "pointer",
              padding: 0, marginBottom: showRoadmap ? 12 : 0,
            }}
          >
            {showRoadmap ? "Hide" : "Show"} revision roadmap →
          </button>
          {showRoadmap && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {plan.revision_roadmap.map((phase, i) => (
                <div key={i} style={{
                  padding: "12px 14px",
                  borderRadius: "var(--radius-md)",
                  border: "0.5px solid var(--border)",
                  background: "var(--bg-subtle)",
                }}>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: "var(--text-primary)" }}>
                    {phase.phase}
                  </div>
                  <ul style={{ paddingLeft: "1rem", display: "flex", flexDirection: "column", gap: 4 }}>
                    {(phase.tasks || []).map((task, j) => (
                      <li key={j} style={{ fontSize: 12, color: "var(--text-secondary)" }}>{task}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
