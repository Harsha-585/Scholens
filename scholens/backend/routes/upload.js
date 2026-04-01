const express = require("express");
const router = express.Router();
const multer = require("multer");
const { extractTextFromBuffer, extractTitle } = require("../services/fileParser");

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];
    const ext = file.originalname?.split(".").pop()?.toLowerCase();
    if (allowed.includes(file.mimetype) || ["pdf", "docx", "txt", "md"].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, and TXT files are supported."), false);
    }
  },
});

// POST /api/upload
router.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  try {
    const text = await extractTextFromBuffer(
      req.file.buffer,
      req.file.mimetype,
      req.file.originalname
    );

    const title = extractTitle(text);
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const charCount = text.length;

    res.json({
      success: true,
      text,
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      wordCount,
      charCount,
      detectedTitle: title,
    });
  } catch (err) {
    console.error("[UPLOAD ERROR]", err.message);
    res.status(422).json({ error: err.message });
  }
});

module.exports = router;
