const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const { analyzeWithRAG, generateImprovementPlan, getAiRuntimeStatus } = require("../services/claudeService");
const { saveReview } = require("../services/historyStore");
const { detectSections, extractTitle } = require("../services/fileParser");
const { retrieveRagEvidence } = require("../services/ragRetriever");

// POST /api/review
// Accepts: { text, domain, venue, dimensions, paperTitle }
router.post("/", async (req, res) => {
  const { text, domain, venue, dimensions, paperTitle } = req.body;

  if (!text || text.trim().length < 50) {
    return res.status(400).json({
      error: "Paper text is too short. Please provide at least an abstract (50+ characters).",
    });
  }

  const aiStatus = getAiRuntimeStatus();
  if (!aiStatus.hasAnyProvider && !aiStatus.localFallbackEnabled) {
    return res.status(500).json({
      error:
        "No AI provider is configured. Set OLLAMA_MODEL for local inference, or OPENAI_API_KEY / GEMINI_API_KEY / ANTHROPIC_API_KEY for cloud inference. You can also enable LOCAL_FALLBACK_ENABLED=true for deterministic local fallback.",
    });
  }

  const selectedDimensions = dimensions || [
    "structure",
    "methodology",
    "literature",
    "clarity",
    "contribution",
  ];

  const targetDomain = domain || "Computer Science / AI";
  const targetVenue = venue || "Top-tier conference";

  try {
    console.log(`[REVIEW] Starting analysis — domain: ${targetDomain}, venue: ${targetVenue}`);

    const ragEvidence = await retrieveRagEvidence({
      domain: targetDomain,
      venue: targetVenue,
      paperTitle,
      paperText: text,
    });

    const reviewData = await analyzeWithRAG(
      text,
      targetDomain,
      targetVenue,
      selectedDimensions,
      paperTitle,
      ragEvidence.contextText
    );

    if ((!reviewData.related_references || reviewData.related_references.length === 0) && ragEvidence.relatedPapers.length) {
      reviewData.related_references = ragEvidence.relatedPapers.map((item) => ({
        title: item.title,
        authors: item.authors,
        year: item.year,
        venue: item.venue,
        relevance: "Retrieved by Scholens RAG for domain/venue alignment.",
        url: item.url,
      }));
    }

    // Enrich with section detection
    const sections = detectSections(text);
    const detectedTitle = extractTitle(text);

    reviewData.detected_sections = sections;
    if (!reviewData.paper_title || reviewData.paper_title === "Untitled Manuscript") {
      reviewData.paper_title = detectedTitle || paperTitle || "Untitled Manuscript";
    }

    // Generate improvement plan
    let improvementPlan = null;
    try {
      improvementPlan = await generateImprovementPlan(reviewData, text);
    } catch (e) {
      console.warn("[REVIEW] Could not generate improvement plan:", e.message);
    }

    const reviewId = uuidv4();
    const result = {
      reviewId,
      domain: targetDomain,
      venue: targetVenue,
      dimensions: selectedDimensions,
      textPreview: text.substring(0, 200),
      ai: {
        provider: reviewData._provider || aiStatus.providerOrder[0] || "unknown",
        providerMode: aiStatus.preferredMode,
      },
      ragSources: {
        standards: ragEvidence.standards,
        relatedPapers: ragEvidence.relatedPapers,
        retrievalMeta: ragEvidence.retrievalMeta,
      },
      review: reviewData,
      improvementPlan,
    };

    delete result.review._provider;

    saveReview(reviewId, result);

    console.log(`[REVIEW] Completed — score: ${reviewData.overall_score}, verdict: ${reviewData.verdict}`);
    res.json(result);
  } catch (err) {
    console.error("[REVIEW ERROR]", err.message);
    res.status(500).json({ error: err.message || "Analysis failed. Please try again." });
  }
});

// POST /api/review/:id/improvement-plan
// Re-generate improvement plan for an existing review
router.post("/:id/improvement-plan", async (req, res) => {
  const { getReview } = require("../services/historyStore");
  const existing = getReview(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: "Review not found" });
  }
  try {
    const plan = await generateImprovementPlan(existing.review, existing.textPreview);
    res.json({ improvementPlan: plan });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
