import React from "react";
import { Link } from "react-router-dom";
import { Search, FileText, BarChart2, Lightbulb, Globe, Cpu } from "lucide-react";

const HOW_IT_WORKS = [
  {
    icon: FileText,
    title: "Upload & Parse",
    desc: "Your PDF, DOCX, or plain text is parsed and segmented into logical sections — abstract, introduction, methods, results, and so on.",
  },
  {
    icon: Globe,
    title: "RAG: Retrieve Standards",
    desc: "Using web search, Scholens retrieves current review criteria for your target venue, related papers in your domain, and recent literature gaps.",
  },
  {
    icon: Cpu,
    title: "Multi-Dimensional Analysis",
    desc: "Claude analyzes your paper across six dimensions: structure, methodology, literature, clarity, contribution, and ethics/reproducibility.",
  },
  {
    icon: Search,
    title: "Structured Findings",
    desc: "Findings are classified as critical, major, or minor — each with a precise description, the location in the paper, and a concrete fix.",
  },
  {
    icon: Lightbulb,
    title: "Improvement Plan",
    desc: "A prioritized action plan estimates revision time and breaks work into phases, so you know exactly what to tackle first.",
  },
  {
    icon: BarChart2,
    title: "Track Progress",
    desc: "Re-submit after revisions to track your score improvement and ensure all critical issues are resolved before submission.",
  },
];

const DIMENSIONS = [
  { name: "Structure & Completeness", desc: "Abstract, intro, related work, methods, results, conclusion — all present and well-organized?" },
  { name: "Methodology Rigor", desc: "Are experiments reproducible? Baselines fair? Statistical analysis sound?" },
  { name: "Literature Coverage", desc: "Are key prior works cited? Is the related work section comprehensive and up to date?" },
  { name: "Writing & Clarity", desc: "Is the language clear? Are figures/tables captioned well? Is terminology consistent?" },
  { name: "Novelty & Contribution", desc: "Are claims well-supported? Is the contribution over baseline clear and significant?" },
  { name: "Ethics & Reproducibility", desc: "Data privacy, potential bias, code/data availability, limitations disclosed?" },
];

export default function AboutPage() {
  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 32, fontWeight: 500, marginBottom: 12 }}>
        About Scholens
      </h1>
      <p style={{ fontSize: 16, color: "var(--text-secondary)", lineHeight: 1.8, marginBottom: "2.5rem", maxWidth: 580 }}>
        Scholens is an intelligent pre-submission paper review system that helps researchers identify
        weaknesses before they reach the peer review stage — using Claude AI with Retrieval-Augmented Generation
        (RAG) to analyze papers the way expert reviewers do.
      </p>

      <div style={{
        padding: "1.25rem 1.5rem",
        borderRadius: "var(--radius-lg)",
        background: "rgba(232,98,42,0.06)",
        borderLeft: "3px solid var(--accent)",
        marginBottom: "2.5rem",
        fontSize: 14, lineHeight: 1.75, color: "var(--text-secondary)",
      }}>
        <strong style={{ color: "var(--text-primary)" }}>The problem:</strong> Many research papers are rejected
        not because the research is poor, but because reviewers find missing sections, weak baselines, inadequate
        related work, or unclear writing. Scholens catches these issues before you submit.
      </div>

      <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 22, marginBottom: "1.25rem" }}>
        How it works
      </h2>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: "2.5rem" }}>
        {HOW_IT_WORKS.map(({ icon: Icon, title, desc }) => (
          <div key={title} style={{
            padding: "1rem 1.25rem",
            borderRadius: "var(--radius-md)",
            border: "0.5px solid var(--border)",
            background: "var(--bg-surface)",
          }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              marginBottom: 8,
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: "var(--radius-sm)",
                background: "var(--bg-hover)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Icon size={14} color="var(--accent)" />
              </div>
              <span style={{ fontSize: 14, fontWeight: 500 }}>{title}</span>
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.7 }}>{desc}</p>
          </div>
        ))}
      </div>

      <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 22, marginBottom: "1.25rem" }}>
        Review dimensions
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: "2.5rem" }}>
        {DIMENSIONS.map((d) => (
          <div key={d.name} style={{
            display: "flex", gap: 12, padding: "10px 14px",
            borderRadius: "var(--radius-md)",
            border: "0.5px solid var(--border)",
            background: "var(--bg-surface)",
          }}>
            <span style={{ color: "var(--accent)", fontSize: 16, flexShrink: 0 }}>→</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 3 }}>{d.name}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{d.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 22, marginBottom: "1rem" }}>
        Technology stack
      </h2>
      <div style={{
        display: "grid", gridTemplateColumns: "1fr 1fr",
        gap: 10, marginBottom: "2.5rem",
        fontSize: 13, color: "var(--text-secondary)",
      }}>
        {[
          ["AI Engine", "Claude claude-sonnet-4-20250514"],
          ["RAG", "Semantic Scholar + Crossref retrieval + Claude synthesis"],
          ["Frontend", "React 18 + Vite + React Router"],
          ["Backend", "Node.js + Express"],
          ["File parsing", "pdf-parse, mammoth (DOCX)"],
          ["Persistence", "Local JSON history store (upgrade-ready to DB)"],
        ].map(([k, v]) => (
          <div key={k} style={{
            padding: "8px 12px", borderRadius: "var(--radius-sm)",
            background: "var(--bg-subtle)", border: "0.5px solid var(--border)",
          }}>
            <span style={{ color: "var(--text-muted)", fontSize: 11, fontWeight: 500 }}>{k}: </span>
            {v}
          </div>
        ))}
      </div>

      <Link
        to="/"
        style={{
          display: "inline-block", padding: "11px 24px",
          background: "var(--accent)", color: "white",
          borderRadius: "var(--radius-md)", fontSize: 14, fontWeight: 500,
          textDecoration: "none",
        }}
      >
        Start reviewing your paper →
      </Link>
    </div>
  );
}
