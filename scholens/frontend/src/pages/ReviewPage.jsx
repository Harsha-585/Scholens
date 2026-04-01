import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import {
  Upload, FileText, X, ChevronDown, Loader2,
  AlertCircle, BookOpen, Beaker, Globe, TrendingUp, Users, Layers
} from "lucide-react";
import { uploadFile, submitReview } from "../utils/api.js";

const DOMAINS = [
  { value: "Computer Science / AI", icon: "💻" },
  { value: "Biomedical / Life Sciences", icon: "🧬" },
  { value: "Physics / Engineering", icon: "⚛️" },
  { value: "Social Sciences", icon: "👥" },
  { value: "Economics / Finance", icon: "📈" },
  { value: "Interdisciplinary", icon: "🔗" },
];

const VENUES = [
  { value: "Top-tier conference (NeurIPS, CVPR, Nature…)", label: "Top-tier conference" },
  { value: "Mid-tier conference (ICLR, EMNLP…)", label: "Mid-tier conference" },
  { value: "High-impact journal (Nature, Science, Cell…)", label: "High-impact journal" },
  { value: "Domain journal (IEEE, ACM, Elsevier…)", label: "Domain journal" },
  { value: "Workshop / Short paper", label: "Workshop / Short paper" },
  { value: "arXiv preprint", label: "arXiv preprint" },
];

const DIMENSIONS = [
  { id: "structure", label: "Structure & Completeness", description: "Abstract, intro, methods, conclusion" },
  { id: "methodology", label: "Methodology Rigor", description: "Experimental design, baselines, stats" },
  { id: "literature", label: "Literature Coverage", description: "Related work, citation gaps" },
  { id: "clarity", label: "Writing & Clarity", description: "Language, figures, terminology" },
  { id: "contribution", label: "Novelty & Contribution", description: "Claims, significance, originality" },
  { id: "ethics", label: "Ethics & Reproducibility", description: "Bias, data privacy, code availability" },
];

const PROGRESS_STEPS = [
  "Parsing paper structure…",
  "Retrieving venue standards via web search…",
  "Analyzing methodology and experimental design…",
  "Checking literature coverage and citation gaps…",
  "Evaluating novelty and contribution…",
  "Synthesizing reviewer feedback…",
  "Generating improvement recommendations…",
];

export default function ReviewPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [extractedText, setExtractedText] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [domain, setDomain] = useState(DOMAINS[0].value);
  const [venue, setVenue] = useState(VENUES[0].value);
  const [dimensions, setDimensions] = useState(["structure", "methodology", "literature", "clarity", "contribution"]);
  const [analyzing, setAnalyzing] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [fileInfo, setFileInfo] = useState(null);

  const onDrop = useCallback(async (acceptedFiles) => {
    const f = acceptedFiles[0];
    if (!f) return;
    setFile(f);
    setUploadLoading(true);
    try {
      const result = await uploadFile(f);
      setExtractedText(result.text);
      setFileInfo(result);
      toast.success(`Extracted ${result.wordCount?.toLocaleString()} words from ${f.name}`);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to parse file");
      setFile(null);
    } finally {
      setUploadLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt", ".md"],
    },
    maxSize: 20 * 1024 * 1024,
    multiple: false,
    disabled: uploadLoading || analyzing,
  });

  const toggleDimension = (id) => {
    setDimensions((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const clearFile = () => {
    setFile(null);
    setExtractedText("");
    setFileInfo(null);
  };

  const handleAnalyze = async () => {
    const text = extractedText || pasteText;
    if (!text.trim() || text.trim().length < 50) {
      toast.error("Please upload a file or paste at least 50 characters of text");
      return;
    }
    if (dimensions.length === 0) {
      toast.error("Select at least one review dimension");
      return;
    }

    setAnalyzing(true);
    setProgressStep(0);

    // Animate progress steps
    const stepInterval = setInterval(() => {
      setProgressStep((prev) => {
        if (prev < PROGRESS_STEPS.length - 1) return prev + 1;
        clearInterval(stepInterval);
        return prev;
      });
    }, 3500);

    try {
      const result = await submitReview({
        text,
        domain,
        venue,
        dimensions,
        paperTitle: fileInfo?.detectedTitle || "",
      });
      clearInterval(stepInterval);
      navigate(`/results/${result.reviewId}`, { state: { result } });
    } catch (err) {
      clearInterval(stepInterval);
      toast.error(err.response?.data?.error || "Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  if (analyzing) {
    return (
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        justifyContent: "center", minHeight: "calc(100vh - 120px)",
        padding: "2rem",
      }}>
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            background: "var(--accent-subtle)", display: "flex",
            alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem",
          }}>
            <Loader2 size={28} color="var(--accent)" className="spin" style={{ animation: "spin 1.2s linear infinite" }} />
          </div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 24, marginBottom: 8 }}>
            Reviewing your paper
          </h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            This takes 20–40 seconds — Claude is reading and searching the web for related work
          </p>
        </div>

        <div style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 10 }}>
          {PROGRESS_STEPS.map((step, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: "10px 16px", borderRadius: "var(--radius-md)",
              border: `0.5px solid ${i === progressStep ? "var(--accent)" : i < progressStep ? "#16a34a33" : "var(--border)"}`,
              background: i === progressStep ? "var(--accent-subtle)" : i < progressStep ? "rgba(22,163,74,0.04)" : "var(--bg-surface)",
              transition: "all 0.4s",
            }}>
              <div style={{
                width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                background: i === progressStep ? "var(--accent)" : i < progressStep ? "#16a34a" : "var(--border)",
                animation: i === progressStep ? "pulse 1.2s ease-in-out infinite" : "none",
              }} />
              <span style={{
                fontSize: 13,
                color: i === progressStep ? "var(--text-primary)" : i < progressStep ? "#16a34a" : "var(--text-muted)",
                fontWeight: i === progressStep ? 500 : 400,
              }}>
                {step}
              </span>
              {i < progressStep && (
                <span style={{ marginLeft: "auto", fontSize: 11, color: "#16a34a" }}>✓</span>
              )}
            </div>
          ))}
        </div>

        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - 60px)" }}>
      {/* Sidebar */}
      <aside style={{
        width: 300, flexShrink: 0,
        borderRight: "0.5px solid var(--border)",
        padding: "1.5rem 1.25rem",
        display: "flex", flexDirection: "column", gap: "1.25rem",
        overflowY: "auto", background: "var(--bg-surface)",
      }}>
        {/* Upload zone */}
        <div>
          <SectionLabel>Paper upload</SectionLabel>
          {!file ? (
            <div
              {...getRootProps()}
              style={{
                border: `1.5px dashed ${isDragActive ? "var(--accent)" : "var(--border-strong)"}`,
                borderRadius: "var(--radius-lg)",
                padding: "1.5rem 1rem",
                textAlign: "center",
                cursor: "pointer",
                background: isDragActive ? "var(--accent-subtle)" : "var(--bg-subtle)",
                transition: "all 0.2s",
              }}
            >
              <input {...getInputProps()} />
              <Upload size={28} color={isDragActive ? "var(--accent)" : "var(--text-muted)"}
                style={{ marginBottom: 10, display: "block", margin: "0 auto 10px" }} />
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>
                {isDragActive ? "Drop it here" : "Drop PDF, DOCX, or TXT"}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                or click to browse — up to 20MB
              </div>
            </div>
          ) : (
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "10px 12px", borderRadius: "var(--radius-md)",
              border: "0.5px solid var(--border)",
              background: uploadLoading ? "var(--bg-subtle)" : "rgba(22,163,74,0.06)",
            }}>
              {uploadLoading ? (
                <Loader2 size={14} style={{ animation: "spin 1.2s linear infinite", flexShrink: 0 }} />
              ) : (
                <FileText size={14} color="#16a34a" style={{ flexShrink: 0 }} />
              )}
              <span style={{ fontSize: 12, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {uploadLoading ? "Extracting text…" : file.name}
              </span>
              {!uploadLoading && (
                <button onClick={clearFile} style={{
                  border: "none", background: "none", cursor: "pointer",
                  color: "var(--text-muted)", padding: 0, display: "flex", alignItems: "center",
                }}>
                  <X size={14} />
                </button>
              )}
            </div>
          )}
          {fileInfo && (
            <div style={{ marginTop: 6, fontSize: 11, color: "var(--text-muted)" }}>
              {fileInfo.wordCount?.toLocaleString()} words · {Math.round(fileInfo.size / 1024)}KB
            </div>
          )}
        </div>

        {/* Paste text */}
        <div>
          <SectionLabel>Or paste abstract / text</SectionLabel>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Paste your abstract, introduction, or full paper text…"
            disabled={!!extractedText}
            rows={6}
            style={{
              width: "100%", resize: "vertical",
              border: "0.5px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "8px 10px", fontSize: 12, lineHeight: 1.6,
              color: "var(--text-primary)", background: "var(--bg-surface)",
              opacity: extractedText ? 0.5 : 1,
            }}
          />
          {extractedText && (
            <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
              Using extracted file text. Clear file above to use paste instead.
            </div>
          )}
        </div>

        {/* Domain */}
        <div>
          <SectionLabel>Research domain</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {DOMAINS.map((d) => (
              <button
                key={d.value}
                onClick={() => setDomain(d.value)}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "7px 10px", borderRadius: "var(--radius-sm)",
                  border: `0.5px solid ${domain === d.value ? "var(--accent)" : "var(--border)"}`,
                  background: domain === d.value ? "var(--accent-subtle)" : "transparent",
                  fontSize: 12, color: domain === d.value ? "var(--accent)" : "var(--text-secondary)",
                  fontWeight: domain === d.value ? 500 : 400,
                  textAlign: "left", cursor: "pointer", transition: "all 0.15s",
                }}
              >
                <span style={{ fontSize: 14 }}>{d.icon}</span>
                {d.value}
              </button>
            ))}
          </div>
        </div>

        {/* Venue */}
        <div>
          <SectionLabel>Target venue</SectionLabel>
          <select
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            style={{
              width: "100%", padding: "8px 10px",
              border: "0.5px solid var(--border)",
              borderRadius: "var(--radius-md)",
              fontSize: 12, color: "var(--text-primary)",
              background: "var(--bg-surface)",
            }}
          >
            {VENUES.map((v) => (
              <option key={v.value} value={v.value}>{v.label}</option>
            ))}
          </select>
        </div>

        {/* Dimensions */}
        <div>
          <SectionLabel>Review dimensions</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {DIMENSIONS.map((d) => (
              <label key={d.id} style={{
                display: "flex", alignItems: "flex-start", gap: 8,
                cursor: "pointer", padding: "6px 0",
              }}>
                <input
                  type="checkbox"
                  checked={dimensions.includes(d.id)}
                  onChange={() => toggleDimension(d.id)}
                  style={{ marginTop: 2, accentColor: "var(--accent)", flexShrink: 0 }}
                />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500 }}>{d.label}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{d.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Analyze button */}
        <button
          onClick={handleAnalyze}
          disabled={(!extractedText && !pasteText.trim()) || uploadLoading}
          style={{
            width: "100%", padding: "12px",
            background: (!extractedText && !pasteText.trim()) || uploadLoading
              ? "var(--bg-hover)" : "var(--accent)",
            color: (!extractedText && !pasteText.trim()) || uploadLoading
              ? "var(--text-muted)" : "white",
            border: "none", borderRadius: "var(--radius-md)",
            fontSize: 14, fontWeight: 500, cursor: "pointer",
            transition: "all 0.2s", marginTop: "auto",
          }}
        >
          {uploadLoading ? "Parsing file…" : "Analyze Paper →"}
        </button>
      </aside>

      {/* Main content — empty state */}
      <main style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        padding: "3rem 2rem",
      }}>
        <div style={{ textAlign: "center", maxWidth: 520 }}>
          <div style={{
            width: 80, height: 80, borderRadius: "var(--radius-xl)",
            background: "var(--bg-hover)", display: "flex",
            alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem",
          }}>
            <BookOpen size={36} color="var(--text-muted)" strokeWidth={1.5} />
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 28, marginBottom: 12 }}>
            Ready to review your paper
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.7, marginBottom: "2rem" }}>
            Scholens simulates expert peer review before you submit — identifying gaps in methodology,
            literature, structure, and clarity using AI and live web search.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            {[
              { icon: "🔍", title: "RAG-Powered", desc: "Searches current literature and venue standards" },
              { icon: "📋", title: "Structured Feedback", desc: "Critical / major / minor findings with fixes" },
              { icon: "📈", title: "Scored Review", desc: "Readiness score across 6 dimensions" },
            ].map((f) => (
              <div key={f.title} style={{
                padding: "1rem", borderRadius: "var(--radius-md)",
                border: "0.5px solid var(--border)",
                background: "var(--bg-surface)", textAlign: "left",
              }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{f.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>{f.title}</div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 500, textTransform: "uppercase",
      letterSpacing: "0.07em", color: "var(--text-muted)", marginBottom: 8,
    }}>
      {children}
    </div>
  );
}
