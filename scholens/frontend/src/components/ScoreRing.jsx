import React, { useEffect, useRef, useState } from "react";

const VERDICT_COLORS = {
  "Strong Accept": "#16a34a",
  "Accept": "#3b82f6",
  "Borderline Accept": "#d97706",
  "Major Revision": "#ea580c",
  "Reject": "#dc2626",
};

function getScoreColor(score) {
  if (score >= 75) return "#16a34a";
  if (score >= 55) return "#d97706";
  return "#dc2626";
}

export default function ScoreRing({ score, verdict, size = 140 }) {
  const [displayed, setDisplayed] = useState(0);
  const radius = (size / 2) - 10;
  const circumference = 2 * Math.PI * radius;
  const color = getScoreColor(score);
  const offset = circumference - (displayed / 100) * circumference;

  useEffect(() => {
    let frame;
    let cur = 0;
    const step = score / 55;
    const animate = () => {
      cur = Math.min(cur + step, score);
      setDisplayed(Math.round(cur));
      if (cur < score) frame = requestAnimationFrame(animate);
    };
    const t = setTimeout(() => { frame = requestAnimationFrame(animate); }, 200);
    return () => { clearTimeout(t); cancelAnimationFrame(frame); };
  }, [score]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke="var(--border)" strokeWidth={9}
          />
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none" stroke={color} strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.05s linear" }}
          />
        </svg>
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
        }}>
          <span style={{
            fontFamily: "var(--font-serif)", fontSize: size * 0.22,
            fontWeight: 600, color, lineHeight: 1,
          }}>
            {displayed}
          </span>
          <span style={{ fontSize: size * 0.085, color: "var(--text-muted)" }}>/100</span>
        </div>
      </div>
      {verdict && (
        <span style={{
          fontSize: 12, fontWeight: 600, padding: "4px 12px",
          borderRadius: 99, letterSpacing: "0.03em",
          background: `${VERDICT_COLORS[verdict] || "#888"}18`,
          color: VERDICT_COLORS[verdict] || "#888",
        }}>
          {verdict}
        </span>
      )}
    </div>
  );
}
