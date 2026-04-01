import React, { useEffect, useState } from "react";

const DIM_CONFIG = {
  structure:    { label: "Structure", color: "#3b82f6" },
  methodology:  { label: "Methodology", color: "#7c3aed" },
  literature:   { label: "Literature", color: "#16a34a" },
  clarity:      { label: "Clarity", color: "#d97706" },
  contribution: { label: "Contribution", color: "#e8622a" },
  ethics:       { label: "Ethics", color: "#0d9488" },
};

export default function DimensionBars({ dimensions, notes }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 150);
    return () => clearTimeout(t);
  }, []);

  if (!dimensions) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {Object.entries(dimensions).map(([key, value]) => {
        const cfg = DIM_CONFIG[key] || { label: key, color: "#888" };
        const note = notes?.[key];
        return (
          <div key={key}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{cfg.label}</span>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>{value}/100</span>
            </div>
            <div style={{
              height: 6, background: "var(--bg-hover)",
              borderRadius: 99, overflow: "hidden",
              border: "0.5px solid var(--border)",
            }}>
              <div style={{
                height: "100%", borderRadius: 99,
                background: cfg.color,
                width: animated ? `${value}%` : "0%",
                transition: "width 1s cubic-bezier(.4,0,.2,1)",
              }} />
            </div>
            {note && (
              <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3, lineHeight: 1.5 }}>
                {note}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
