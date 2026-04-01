import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Trash2, ExternalLink, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { fetchHistory, deleteReview, clearHistory } from "../utils/api.js";

const VERDICT_COLORS = {
  "Strong Accept": "#16a34a",
  "Accept": "#3b82f6",
  "Borderline Accept": "#d97706",
  "Major Revision": "#ea580c",
  "Reject": "#dc2626",
};

export default function HistoryPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  const load = async () => {
    try {
      const data = await fetchHistory();
      setReviews(data.reviews || []);
    } catch {
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    try {
      await deleteReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      toast.success("Review deleted");
    } catch {
      toast.error("Failed to delete review");
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Clear all review history?")) return;
    setClearing(true);
    try {
      await clearHistory();
      setReviews([]);
      toast.success("History cleared");
    } catch {
      toast.error("Failed to clear history");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: "2rem 1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 26, fontWeight: 500, marginBottom: 4 }}>
            Review History
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            {reviews.length} stored review{reviews.length !== 1 ? "s" : ""}
          </p>
        </div>
        {reviews.length > 0 && (
          <button
            onClick={handleClearAll}
            disabled={clearing}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px", border: "0.5px solid var(--border)",
              borderRadius: "var(--radius-md)", fontSize: 13,
              background: "var(--bg-surface)", cursor: "pointer",
              color: "var(--text-secondary)",
            }}
          >
            <Trash2 size={13} />
            {clearing ? "Clearing…" : "Clear all"}
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ fontSize: 14, color: "var(--text-muted)", padding: "2rem 0" }}>
          Loading…
        </div>
      ) : reviews.length === 0 ? (
        <div style={{
          textAlign: "center", padding: "4rem 2rem",
          border: "1.5px dashed var(--border)", borderRadius: "var(--radius-lg)",
        }}>
          <Clock size={40} color="var(--text-muted)" style={{ margin: "0 auto 1rem", opacity: 0.4 }} />
          <h3 style={{ fontFamily: "var(--font-serif)", fontSize: 18, marginBottom: 8 }}>
            No reviews yet
          </h3>
          <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: "1.5rem" }}>
            Submit a paper from the Review tab to see results here.
          </p>
          <Link
            to="/"
            style={{
              display: "inline-block", padding: "8px 20px",
              background: "var(--accent)", color: "white",
              borderRadius: "var(--radius-md)", fontSize: 13, fontWeight: 500,
            }}
          >
            Start reviewing →
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {reviews.map((r) => (
            <div
              key={r.id}
              style={{
                padding: "14px 16px",
                border: "0.5px solid var(--border)",
                borderRadius: "var(--radius-lg)",
                background: "var(--bg-surface)",
                display: "flex", alignItems: "center", gap: "1rem",
              }}
            >
              <div style={{
                width: 42, height: 42, borderRadius: "var(--radius-md)",
                background: "var(--bg-hover)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <FileText size={18} color="var(--text-muted)" />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 14, fontWeight: 500,
                  whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  marginBottom: 4,
                }}>
                  {r.paperTitle || "Untitled Manuscript"}
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {r.verdict && (
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: "2px 8px",
                      borderRadius: 99,
                      background: `${VERDICT_COLORS[r.verdict] || "#888"}15`,
                      color: VERDICT_COLORS[r.verdict] || "#888",
                    }}>
                      {r.verdict}
                    </span>
                  )}
                  {r.overallScore && (
                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                      Score: {r.overallScore}/100
                    </span>
                  )}
                  <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {r.domain}
                  </span>
                  <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {new Date(r.createdAt).toLocaleDateString()} {new Date(r.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                <Link
                  to={`/results/${r.id}`}
                  style={{
                    display: "flex", alignItems: "center", gap: 5,
                    padding: "6px 12px", borderRadius: "var(--radius-sm)",
                    border: "0.5px solid var(--border)",
                    fontSize: 12, color: "var(--text-primary)",
                    textDecoration: "none",
                    background: "var(--bg-surface)",
                  }}
                >
                  <ExternalLink size={11} /> View
                </Link>
                <button
                  onClick={() => handleDelete(r.id)}
                  style={{
                    display: "flex", alignItems: "center",
                    padding: "6px 8px", borderRadius: "var(--radius-sm)",
                    border: "0.5px solid var(--border)",
                    background: "none", cursor: "pointer",
                    color: "var(--text-muted)",
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
