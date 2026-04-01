import React, { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Download, CheckSquare, FileSearch, Layers, BookOpen, Zap, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import { fetchReview } from "../utils/api.js";
import ScoreRing from "../components/ScoreRing.jsx";
import DimensionBars from "../components/DimensionBars.jsx";
import FindingCard from "../components/FindingCard.jsx";
import Checklist from "../components/Checklist.jsx";
import RelatedRefs from "../components/RelatedRefs.jsx";
import ImprovementPlan from "../components/ImprovementPlan.jsx";

const TABS = [
  { id: "overview", label: "Overview", icon: Layers },
  { id: "findings", label: "Findings", icon: FileSearch },
  { id: "literature", label: "Literature", icon: BookOpen },
  { id: "plan", label: "Action Plan", icon: Zap },
  { id: "checklist", label: "Checklist", icon: CheckSquare },
];

export default function ResultsPage() {
  const { reviewId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(location.state?.result || null);
  const [loading, setLoading] = useState(!data);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!data) {
      fetchReview(reviewId)
        .then(setData)
        .catch(() => {
          toast.error("Review not found");
          navigate("/");
        })
        .finally(() => setLoading(false));
    }
  }, [reviewId]);

  const exportReport = () => {
    if (!data) return;
    const r = data.review;
    let txt = `SCHOLENS PAPER REVIEW REPORT\n${"=".repeat(50)}\n\n`;
    txt += `Paper: ${r.paper_title}\n`;
    txt += `Type: ${r.paper_type}\n`;
    txt += `Domain: ${data.domain}\n`;
    txt += `Target Venue: ${data.venue}\n`;
    txt += `Overall Score: ${r.overall_score}/100\n`;
    txt += `Verdict: ${r.verdict}\n`;
    txt += `Date: ${new Date().toLocaleDateString()}\n\n`;
    txt += `EXECUTIVE SUMMARY\n${"-".repeat(30)}\n${r.executive_summary || r.summary}\n\n`;
    txt += `STRENGTHS\n${"-".repeat(30)}\n`;
    (r.strengths || []).forEach((s, i) => { txt += `${i + 1}. ${s}\n`; });
    txt += `\nFINDINGS\n${"-".repeat(30)}\n`;
    (r.findings || []).forEach((f, i) => {
      txt += `\n[${f.severity?.toUpperCase()}] ${f.title}\n`;
      txt += `Category: ${f.category} | Location: ${f.location || "—"}\n`;
      txt += `${f.description}\n`;
      txt += `→ Fix: ${f.suggestion}\n`;
    });
    txt += `\nRELATED WORK TO CONSIDER\n${"-".repeat(30)}\n`;
    (r.related_references || []).forEach((ref) => {
      txt += `• ${ref.title} (${ref.year || "—"}) — ${ref.relevance}\n`;
    });
    txt += `\nRAG EVIDENCE TRACE\n${"-".repeat(30)}\n`;
    if (standards.length === 0 && retrievedPapers.length === 0) {
      txt += "No external evidence trace available.\n";
    } else {
      if (standards.length > 0) {
        txt += "Venue standards:\n";
        standards.forEach((s, i) => {
          txt += `${i + 1}. ${s.title} (${s.year || "—"}, ${s.source || "source unknown"})\n`;
        });
      }
      if (retrievedPapers.length > 0) {
        txt += "\nRetrieved literature:\n";
        retrievedPapers.forEach((p, i) => {
          txt += `${i + 1}. ${p.title} (${p.year || "—"}, ${p.venue || "venue unknown"}, citations: ${p.citationCount || 0})\n`;
        });
      }
    }
    if (data.improvementPlan) {
      txt += `\nACTION PLAN\n${"-".repeat(30)}\n`;
      txt += `Estimated revision time: ${data.improvementPlan.estimated_revision_time}\n\n`;
      (data.improvementPlan.priority_actions || []).forEach((a, i) => {
        txt += `${i + 1}. ${a.action} [Effort: ${a.effort}, Impact: ${a.impact}]\n`;
      });
    }
    const blob = new Blob([txt], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `scholens-review-${reviewId?.slice(0, 8)}.txt`;
    a.click();
    toast.success("Report exported");
  };

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <div style={{ fontSize: 14, color: "var(--text-muted)" }}>Loading review…</div>
      </div>
    );
  }

  if (!data) return null;

  const r = data.review;
  const ragSources = data.ragSources || {};
  const standards = ragSources.standards || [];
  const retrievedPapers = ragSources.relatedPapers || [];
  const retrievalMeta = ragSources.retrievalMeta || null;
  const findings = r.findings || [];
  const criticalCount = findings.filter((f) => f.severity === "critical").length;
  const majorCount = findings.filter((f) => f.severity === "major").length;
  const minorCount = findings.filter((f) => f.severity === "minor").length;

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "1.5rem 1.5rem" }}>
      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: "1.5rem" }}>
        <Link
          to="/"
          style={{
            display: "flex", alignItems: "center", gap: 6,
            fontSize: 13, color: "var(--text-muted)",
            textDecoration: "none", padding: "6px 10px",
            borderRadius: "var(--radius-sm)",
            border: "0.5px solid var(--border)",
            background: "var(--bg-surface)",
          }}
        >
          <ArrowLeft size={13} /> New review
        </Link>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 500 }}>
            {r.paper_title || "Review Report"}
          </h1>
          <div style={{ display: "flex", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
            {r.paper_type && <Tag>{r.paper_type}</Tag>}
            {data.domain && <Tag>{data.domain}</Tag>}
            {r.domain_detected && r.domain_detected !== data.domain && <Tag>{r.domain_detected}</Tag>}
          </div>
        </div>
        <button
          onClick={exportReport}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "7px 14px", border: "0.5px solid var(--border)",
            borderRadius: "var(--radius-md)", fontSize: 13,
            background: "var(--bg-surface)", cursor: "pointer",
            color: "var(--text-primary)",
          }}
        >
          <Download size={13} /> Export
        </button>
      </div>

      {/* Score + summary strip */}
      <div style={{
        display: "grid", gridTemplateColumns: "auto 1fr",
        gap: "1.5rem", marginBottom: "1.5rem",
        padding: "1.5rem", borderRadius: "var(--radius-lg)",
        border: "0.5px solid var(--border)", background: "var(--bg-surface)",
      }}>
        <ScoreRing score={r.overall_score || 0} verdict={r.verdict} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{
            display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap",
          }}>
            {criticalCount > 0 && <CountBadge count={criticalCount} label="critical" color="#dc2626" />}
            {majorCount > 0 && <CountBadge count={majorCount} label="major" color="#d97706" />}
            {minorCount > 0 && <CountBadge count={minorCount} label="minor" color="#16a34a" />}
            {r.venue_fit?.score && (
              <span style={{
                fontSize: 11, padding: "3px 10px", borderRadius: 99,
                background: "var(--bg-hover)", color: "var(--text-secondary)",
              }}>
                Venue fit: {r.venue_fit.score}/100
              </span>
            )}
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.75, color: "var(--text-secondary)" }}>
            {r.executive_summary || r.summary}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: "flex", gap: 4, marginBottom: "1.5rem",
        borderBottom: "0.5px solid var(--border)", paddingBottom: 0,
      }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "8px 14px",
              border: "none",
              borderBottom: activeTab === id ? "2px solid var(--accent)" : "2px solid transparent",
              background: "none", cursor: "pointer",
              fontSize: 13, fontWeight: activeTab === id ? 500 : 400,
              color: activeTab === id ? "var(--accent)" : "var(--text-muted)",
              marginBottom: -1,
            }}
          >
            <Icon size={13} />
            {label}
            {id === "findings" && findings.length > 0 && (
              <span style={{
                fontSize: 10, padding: "1px 6px", borderRadius: 99,
                background: "var(--bg-hover)", color: "var(--text-muted)",
              }}>
                {findings.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
            <div>
              <SectionTitle>Dimension Scores</SectionTitle>
              <DimensionBars dimensions={r.dimensions} notes={r.dimension_notes} />
            </div>
            <div>
              <SectionTitle>Strengths</SectionTitle>
              <ul style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(r.strengths || []).map((s, i) => (
                  <li key={i} style={{
                    display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13,
                    color: "var(--text-secondary)", lineHeight: 1.6, listStyle: "none",
                  }}>
                    <span style={{ color: "#16a34a", marginTop: 2, flexShrink: 0 }}>✓</span>
                    {s}
                  </li>
                ))}
              </ul>

              {r.weaknesses && r.weaknesses.length > 0 && (
                <>
                  <SectionTitle style={{ marginTop: "1.5rem" }}>Key Weaknesses</SectionTitle>
                  <ul style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {r.weaknesses.map((w, i) => (
                      <li key={i} style={{
                        display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13,
                        color: "var(--text-secondary)", lineHeight: 1.6, listStyle: "none",
                      }}>
                        <span style={{ color: "#dc2626", marginTop: 2, flexShrink: 0 }}>✗</span>
                        {w}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {r.venue_fit && (
                <>
                  <SectionTitle style={{ marginTop: "1.5rem" }}>Venue Fit</SectionTitle>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7 }}>
                    {r.venue_fit.notes}
                  </p>
                  {r.venue_fit.suggestions?.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginBottom: 4 }}>
                        ALTERNATIVE VENUES
                      </div>
                      {r.venue_fit.suggestions.map((s, i) => (
                        <div key={i} style={{ fontSize: 12, color: "var(--text-secondary)", padding: "4px 0" }}>
                          • {s}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === "findings" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {findings.length === 0
              ? <EmptyState message="No findings — your paper looks strong!" />
              : findings.map((f, i) => <FindingCard key={f.id || i} finding={f} index={i} />)
            }
          </div>
        )}

        {activeTab === "literature" && (
          <div>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: "1rem", lineHeight: 1.7 }}>
              The following papers were retrieved via web search and are highly relevant to your work.
              Consider citing or comparing against them.
            </p>
            <RelatedRefs refs={r.related_references} />
            {(!r.related_references || r.related_references.length === 0) && (
              <EmptyState message="No related references were retrieved. Try running the review again." />
            )}

            <SectionTitle style={{ marginTop: "1.5rem" }}>Evidence Trace</SectionTitle>
            {retrievalMeta && (
              <div style={{
                fontSize: 12,
                color: "var(--text-muted)",
                marginBottom: "0.9rem",
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
              }}>
                <span>Standards: {retrievalMeta.standardsCount || 0}</span>
                <span>Related papers: {retrievalMeta.relatedPapersCount || 0}</span>
                <span>Generated: {retrievalMeta.generatedAt ? new Date(retrievalMeta.generatedAt).toLocaleString() : "n/a"}</span>
                {retrievalMeta.partialFailure && <span style={{ color: "#d97706" }}>Partial retrieval fallback used</span>}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginBottom: 8 }}>
                  VENUE STANDARDS
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {standards.length === 0 && (
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>No venue standard sources were retrieved.</div>
                  )}
                  {standards.map((s, i) => (
                    <div key={i} style={{
                      padding: "10px 12px",
                      border: "0.5px solid var(--border)",
                      borderRadius: "var(--radius-md)",
                      background: "var(--bg-surface)",
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>{s.title}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: s.url ? 6 : 0 }}>
                        {[s.year, s.source].filter(Boolean).join(" · ")}
                      </div>
                      {s.snippet && <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>{s.snippet}</div>}
                      {s.url && (
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: "inline-flex", gap: 5, marginTop: 6, fontSize: 11, color: "var(--accent)" }}
                        >
                          Source <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginBottom: 8 }}>
                  RETRIEVED LITERATURE
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {retrievedPapers.length === 0 && (
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>No literature trace available.</div>
                  )}
                  {retrievedPapers.map((p, i) => (
                    <div key={i} style={{
                      padding: "10px 12px",
                      border: "0.5px solid var(--border)",
                      borderRadius: "var(--radius-md)",
                      background: "var(--bg-surface)",
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>{p.title}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: p.snippet ? 6 : 0 }}>
                        {[p.year, p.venue, `citations: ${p.citationCount || 0}`].filter(Boolean).join(" · ")}
                      </div>
                      {p.snippet && <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>{p.snippet}</div>}
                      {p.url && (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: "inline-flex", gap: 5, marginTop: 6, fontSize: 11, color: "var(--accent)" }}
                        >
                          Open paper <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "plan" && (
          <ImprovementPlan plan={data.improvementPlan} />
        )}

        {activeTab === "checklist" && (
          <div style={{ maxWidth: 520 }}>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: "1rem", lineHeight: 1.7 }}>
              Sections detected in your paper based on structural analysis.
            </p>
            <Checklist checklist={r.checklist} />

            {r.rewrite_suggestions && r.rewrite_suggestions.length > 0 && (
              <>
                <SectionTitle style={{ marginTop: "1.5rem" }}>Rewrite Tips</SectionTitle>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {r.rewrite_suggestions.map((tip, i) => (
                    <div key={i} style={{
                      padding: "12px 14px", borderRadius: "var(--radius-md)",
                      border: "0.5px solid var(--border)",
                      background: "var(--bg-surface)",
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{tip.section}</div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
                        Issue: {tip.original_issue}
                      </div>
                      <div style={{
                        fontSize: 12, lineHeight: 1.6, color: "var(--text-secondary)",
                        padding: "8px 10px", borderRadius: "var(--radius-sm)",
                        background: "rgba(59,130,246,0.05)",
                        borderLeft: "2px solid #3b82f6",
                      }}>
                        {tip.rewrite_tip}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Tag({ children }) {
  return (
    <span style={{
      fontSize: 11, padding: "2px 8px", borderRadius: 6,
      background: "var(--bg-hover)", color: "var(--text-muted)",
      border: "0.5px solid var(--border)",
    }}>
      {children}
    </span>
  );
}

function CountBadge({ count, label, color }) {
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: "3px 10px",
      borderRadius: 99,
      background: `${color}12`,
      color,
    }}>
      {count} {label}
    </span>
  );
}

function SectionTitle({ children, style }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 600, textTransform: "uppercase",
      letterSpacing: "0.06em", color: "var(--text-muted)",
      marginBottom: 12, paddingBottom: 8,
      borderBottom: "0.5px solid var(--border)",
      ...style,
    }}>
      {children}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div style={{
      padding: "3rem", textAlign: "center",
      fontSize: 14, color: "var(--text-muted)",
    }}>
      {message}
    </div>
  );
}
