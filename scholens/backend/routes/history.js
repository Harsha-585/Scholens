const express = require("express");
const router = express.Router();
const {
  getAllReviews,
  getReview,
  deleteReview,
  clearAll,
  getStorageInfo,
} = require("../services/historyStore");

// GET /api/history
router.get("/", (req, res) => {
  const reviews = getAllReviews();
  // Return summary list (not full review data to keep response small)
  const summaries = reviews.map((r) => ({
    id: r.id,
    createdAt: r.createdAt,
    paperTitle: r.review?.paper_title || "Untitled",
    overallScore: r.review?.overall_score,
    verdict: r.review?.verdict,
    domain: r.domain,
    venue: r.venue,
    textPreview: r.textPreview,
  }));
  res.json({ reviews: summaries, total: summaries.length, storage: getStorageInfo() });
});

// GET /api/history/:id
router.get("/:id", (req, res) => {
  const review = getReview(req.params.id);
  if (!review) {
    return res.status(404).json({ error: "Review not found" });
  }
  res.json(review);
});

// DELETE /api/history/:id
router.delete("/:id", (req, res) => {
  const deleted = deleteReview(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: "Review not found" });
  }
  res.json({ success: true, message: "Review deleted" });
});

// DELETE /api/history
router.delete("/", (req, res) => {
  clearAll();
  res.json({ success: true, message: "All reviews cleared" });
});

module.exports = router;
