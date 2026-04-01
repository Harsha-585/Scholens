const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

async function extractTextFromBuffer(buffer, mimetype, originalName) {
  const ext = originalName?.split(".").pop()?.toLowerCase();

  if (mimetype === "application/pdf" || ext === "pdf") {
    return extractFromPDF(buffer);
  }

  if (
    mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    ext === "docx"
  ) {
    return extractFromDOCX(buffer);
  }

  if (mimetype === "text/plain" || ext === "txt" || ext === "md") {
    return buffer.toString("utf-8");
  }

  throw new Error(`Unsupported file type: ${mimetype || ext}. Please upload PDF, DOCX, or TXT.`);
}

async function extractFromPDF(buffer) {
  try {
    const data = await pdfParse(buffer);
    const text = data.text;
    if (!text || text.trim().length < 50) {
      throw new Error("PDF appears to be scanned or has no extractable text. Please use a text-based PDF.");
    }
    return text;
  } catch (e) {
    if (e.message.includes("scanned")) throw e;
    throw new Error("Failed to parse PDF: " + e.message);
  }
}

async function extractFromDOCX(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    if (!result.value || result.value.trim().length < 50) {
      throw new Error("DOCX file appears to be empty or has no text content.");
    }
    return result.value;
  } catch (e) {
    throw new Error("Failed to parse DOCX: " + e.message);
  }
}

function detectSections(text) {
  const sections = {};
  const patterns = {
    abstract: /\b(abstract)\b/i,
    introduction: /\b(introduction|1\.\s*introduction)\b/i,
    related_work: /\b(related\s*work|background|literature\s*review)\b/i,
    methodology: /\b(method|methodology|approach|proposed\s*method)\b/i,
    experiments: /\b(experiment|evaluation|results|performance)\b/i,
    conclusion: /\b(conclusion|summary|future\s*work)\b/i,
    references: /\b(references|bibliography)\b/i,
  };

  for (const [key, pattern] of Object.entries(patterns)) {
    sections[key] = pattern.test(text);
  }

  return sections;
}

function extractTitle(text) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  // Title is usually one of the first non-empty lines, reasonably short
  for (const line of lines.slice(0, 10)) {
    if (line.length > 10 && line.length < 200 && !/^\d/.test(line)) {
      return line;
    }
  }
  return null;
}

module.exports = { extractTextFromBuffer, detectSections, extractTitle };
