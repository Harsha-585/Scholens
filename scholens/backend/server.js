require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");

const reviewRoutes = require("./routes/review");
const uploadRoutes = require("./routes/upload");
const historyRoutes = require("./routes/history");
const { getStorageInfo } = require("./services/historyStore");
const { getAiRuntimeStatus } = require("./services/claudeService");

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(morgan("dev"));

// CORS
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    methods: ["GET", "POST", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many requests, please wait before analyzing another paper.",
  },
});
app.use("/api/review", limiter);

// Routes
app.use("/api/review", reviewRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/history", historyRoutes);

// Health check
app.get("/api/health", (req, res) => {
  const aiStatus = getAiRuntimeStatus();

  res.json({
    status: "ok",
    version: "1.1.0",
    timestamp: new Date().toISOString(),
    ai: aiStatus,
    retrieval: {
      semanticScholar: true,
      crossref: true,
    },
    history: getStorageInfo(),
  });
});

// Serve frontend build in production
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
  });
}

// Global error handler
app.use((err, req, res, next) => {
  console.error("[ERROR]", err.message);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

app.listen(PORT, () => {
  const aiStatus = getAiRuntimeStatus();

  console.log(`\n🎓 Scholens backend running at http://localhost:${PORT}`);
  console.log(`   AI provider mode: ${aiStatus.preferredMode}`);
  console.log(`   Ollama: ${aiStatus.ollamaConfigured ? "✓ Configured" : "✗ Missing OLLAMA_MODEL"}`);
  console.log(`   Gemini: ${aiStatus.geminiConfigured ? "✓ Configured" : "✗ Missing GEMINI_API_KEY"}`);
  console.log(`   Anthropic: ${aiStatus.anthropicConfigured ? "✓ Configured" : "✗ Missing ANTHROPIC_API_KEY"}\n`);
});

module.exports = app;
