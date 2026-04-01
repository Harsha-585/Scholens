const Anthropic = require("@anthropic-ai/sdk");

const anthropicClient = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-pro";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const AI_PROVIDER = (process.env.AI_PROVIDER || "auto").toLowerCase();
const LOCAL_FALLBACK_ENABLED = (process.env.LOCAL_FALLBACK_ENABLED || "true").toLowerCase() !== "false";

const SYSTEM_PROMPT = `You are an expert academic peer reviewer with deep knowledge across Computer Science, AI, Biomedical Sciences, Physics, Social Sciences, and Economics. You have reviewed papers for top venues including NeurIPS, ICML, Nature, Science, CVPR, ACL, and similar conferences and journals.

Your task is to perform a thorough pre-submission review of a research paper, simulating what a rigorous peer reviewer would identify. Use web search to retrieve current standards, find related work, and verify claims.

IMPORTANT: Return ONLY a valid JSON object. No markdown, no backticks, no extra text.

JSON structure:
{
  "paper_title": "string — inferred title or 'Untitled Manuscript'",
  "paper_type": "one of: Empirical Study | Survey/Review | Theoretical | System Paper | Position Paper | Case Study",
  "domain_detected": "string — detected research domain",
  "overall_score": integer 1-100,
  "verdict": "one of: Strong Accept | Accept | Borderline Accept | Major Revision | Reject",
  "confidence": integer 1-100,
  "executive_summary": "string — 3-4 sentences a program chair would write",
  "summary": "string — 2-3 sentence overall assessment",
  "dimensions": {
    "structure": integer 1-100,
    "methodology": integer 1-100,
    "literature": integer 1-100,
    "clarity": integer 1-100,
    "contribution": integer 1-100,
    "ethics": integer 1-100
  },
  "dimension_notes": {
    "structure": "string — 1-2 sentence note",
    "methodology": "string",
    "literature": "string",
    "clarity": "string",
    "contribution": "string",
    "ethics": "string"
  },
  "strengths": ["string", "string", "string"],
  "weaknesses": ["string", "string"],
  "findings": [
    {
      "id": "F1",
      "severity": "critical | major | minor",
      "category": "structure | methodology | literature | clarity | contribution | ethics",
      "title": "string — short descriptive title",
      "description": "string — detailed 2-4 sentence explanation",
      "location": "string — where in the paper (e.g., 'Section 3 - Methodology', 'Abstract')",
      "suggestion": "string — specific actionable fix in 2-3 sentences",
      "example": "string — optional concrete example of the fix or null"
    }
  ],
  "related_references": [
    {
      "title": "string",
      "authors": "string",
      "year": "string",
      "venue": "string",
      "relevance": "string — why this should be cited or compared",
      "url": "string or null"
    }
  ],
  "venue_fit": {
    "score": integer 1-100,
    "notes": "string — is this paper appropriate for the target venue?",
    "suggestions": ["string — alternative venues if not a fit"]
  },
  "checklist": {
    "has_abstract": boolean,
    "has_introduction": boolean,
    "has_related_work": boolean,
    "has_methodology": boolean,
    "has_experiments": boolean,
    "has_results": boolean,
    "has_conclusion": boolean,
    "has_references": boolean,
    "has_limitations": boolean,
    "has_reproducibility": boolean
  },
  "rewrite_suggestions": [
    {
      "section": "string",
      "original_issue": "string",
      "rewrite_tip": "string"
    }
  ]
}

Be rigorous and specific. Provide 5-9 findings. Tailor all feedback to the target domain and venue.`;

function clampScore(value, min = 1, max = 100) {
  if (typeof value !== "number" || Number.isNaN(value)) return value;
  return Math.min(max, Math.max(min, value));
}

function extractJsonObject(rawText, parseErrorMessage) {
  const jsonMatch = String(rawText || "").match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(parseErrorMessage);
  }

  try {
    return JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error(parseErrorMessage);
  }
}

function getProviderOrder() {
  if (AI_PROVIDER === "ollama") return ["ollama"];
  if (AI_PROVIDER === "anthropic") return ["anthropic"];
  if (AI_PROVIDER === "gemini") return ["gemini"];
  if (AI_PROVIDER === "openai") return ["openai"];

  // Auto mode prefers local Ollama, then OpenAI, then Gemini, then Anthropic.
  return OLLAMA_MODEL
    ? ["ollama", "openai", "gemini", "anthropic"]
    : ["openai", "gemini", "anthropic", "ollama"];
}

function getAiRuntimeStatus() {
  const anthropicConfigured = !!process.env.ANTHROPIC_API_KEY;
  const ollamaConfigured = !!OLLAMA_MODEL;
  const geminiConfigured = !!GEMINI_API_KEY;
  const openaiConfigured = !!OPENAI_API_KEY;
  const providerOrder = getProviderOrder();

  return {
    preferredMode: AI_PROVIDER,
    providerOrder,
    hasAnyProvider: anthropicConfigured || ollamaConfigured || geminiConfigured || openaiConfigured,
    localFallbackEnabled: LOCAL_FALLBACK_ENABLED,
    anthropicConfigured,
    ollamaConfigured,
    geminiConfigured,
    openaiConfigured,
    ollama: {
      baseUrl: OLLAMA_BASE_URL,
      model: OLLAMA_MODEL || null,
    },
    openai: {
      model: OPENAI_MODEL,
    },
    gemini: {
      model: GEMINI_MODEL,
    },
    anthropic: {
      model: ANTHROPIC_MODEL,
    },
  };
}

function hasSection(text, patterns) {
  return patterns.some((p) => p.test(text));
}

function buildChecklist(paperText) {
  const lower = String(paperText || "").toLowerCase();
  return {
    has_abstract: hasSection(lower, [/\babstract\b/]),
    has_introduction: hasSection(lower, [/\bintroduction\b/]),
    has_related_work: hasSection(lower, [/\brelated work\b/, /\bliterature review\b/, /\bbackground\b/]),
    has_methodology: hasSection(lower, [/\bmethod\b/, /\bmethodology\b/, /\bapproach\b/]),
    has_experiments: hasSection(lower, [/\bexperiment\b/, /\bevaluation\b/, /\bresults\b/]),
    has_results: hasSection(lower, [/\bresults\b/, /\bfindings\b/]),
    has_conclusion: hasSection(lower, [/\bconclusion\b/, /\bdiscussion\b/]),
    has_references: hasSection(lower, [/\breferences\b/, /\bbibliography\b/]),
    has_limitations: hasSection(lower, [/\blimitations\b/, /\bthreats to validity\b/]),
    has_reproducibility: hasSection(lower, [/\bcode availability\b/, /\breproducibility\b/, /\bgithub\b/, /\bseed\b/]),
  };
}

function scoreToVerdict(score) {
  if (score >= 85) return "Strong Accept";
  if (score >= 75) return "Accept";
  if (score >= 65) return "Borderline Accept";
  if (score >= 50) return "Major Revision";
  return "Reject";
}

function buildLocalFallbackReview(paperText, domain, venue, dimensions, paperTitle, providerError) {
  const checklist = buildChecklist(paperText);

  const structure = clampScore(40 + (Object.values(checklist).filter(Boolean).length * 5));
  const methodology = clampScore(checklist.has_methodology ? (checklist.has_experiments ? 68 : 56) : 42);
  const literature = clampScore(checklist.has_related_work && checklist.has_references ? 70 : 48);
  const clarity = clampScore(paperText.length > 2500 ? 68 : 58);
  const contribution = clampScore(62);
  const ethics = clampScore(/\bethic|bias|fairness|privacy|safety\b/i.test(paperText) ? 66 : 52);

  const overallScore = clampScore(
    Math.round((structure + methodology + literature + clarity + contribution + ethics) / 6)
  );

  const findings = [];
  if (!checklist.has_abstract) {
    findings.push({
      id: "F1",
      severity: "critical",
      category: "structure",
      title: "Missing abstract section",
      description: "The manuscript text does not clearly present a dedicated abstract. Reviewers rely on the abstract to quickly assess novelty, method, and main results.",
      location: "Front matter",
      suggestion: "Add a concise abstract that states the problem, method, experimental setup, and key quantitative outcomes.",
      example: null,
    });
  }
  if (!checklist.has_related_work) {
    findings.push({
      id: `F${findings.length + 1}`,
      severity: "major",
      category: "literature",
      title: "Related work coverage is unclear",
      description: "The paper does not show a clearly labeled related work/literature review section. This weakens novelty positioning and baseline justification.",
      location: "Literature section",
      suggestion: "Add a related work section comparing the method against at least 5-10 recent papers and clarify differentiators.",
      example: null,
    });
  }
  if (!checklist.has_methodology) {
    findings.push({
      id: `F${findings.length + 1}`,
      severity: "critical",
      category: "methodology",
      title: "Methodology details are insufficient",
      description: "A clear methods section was not detected. Without explicit design, assumptions, and implementation details, the work is hard to evaluate or reproduce.",
      location: "Methodology",
      suggestion: "Define model/system pipeline, datasets, hyperparameters, and evaluation protocol in a structured methodology section.",
      example: null,
    });
  }
  if (!checklist.has_experiments || !checklist.has_results) {
    findings.push({
      id: `F${findings.length + 1}`,
      severity: "major",
      category: "methodology",
      title: "Experimental validation is weak",
      description: "The manuscript does not clearly expose experiments and results in a reviewer-friendly format. This weakens evidence for claimed contributions.",
      location: "Experiments/Results",
      suggestion: "Include a dedicated experiments section with baselines, ablations, and statistical reporting for all key claims.",
      example: null,
    });
  }
  if (!checklist.has_references) {
    findings.push({
      id: `F${findings.length + 1}`,
      severity: "critical",
      category: "literature",
      title: "Reference list not detected",
      description: "No clear references section was detected in the supplied text. Missing references can trigger immediate desk rejection in many venues.",
      location: "Back matter",
      suggestion: "Add a complete references section with consistent citation format and up-to-date prior work.",
      example: null,
    });
  }
  if (!checklist.has_limitations) {
    findings.push({
      id: `F${findings.length + 1}`,
      severity: "minor",
      category: "ethics",
      title: "Limitations and risks not explicit",
      description: "A limitations or threats-to-validity discussion was not detected. Modern review criteria typically expect this section.",
      location: "Discussion/Conclusion",
      suggestion: "Add a limitations section covering failure modes, generalization risks, and future mitigation plans.",
      example: null,
    });
  }

  while (findings.length < 5) {
    findings.push({
      id: `F${findings.length + 1}`,
      severity: "minor",
      category: "clarity",
      title: "Presentation can be tightened",
      description: "Some technical arguments can be made easier to verify by adding clearer transitions and explicit claim-to-evidence mapping.",
      location: "Multiple sections",
      suggestion: "Use subsection summaries and ensure every major claim references either a theorem, experiment, or citation.",
      example: null,
    });
  }

  const verdict = scoreToVerdict(overallScore);
  const title = paperTitle || "Untitled Manuscript";

  return {
    paper_title: title,
    paper_type: "Empirical Study",
    domain_detected: domain || "Computer Science / AI",
    overall_score: overallScore,
    verdict,
    confidence: 58,
    executive_summary:
      "This is an automated fallback pre-review generated because external AI providers were unavailable. The manuscript appears to have partial submission readiness but still requires structural and methodological strengthening before peer review.",
    summary:
      "The submission has foundational elements but lacks enough clarity/completeness in key reviewer checkpoints. Addressing the listed findings should substantially improve review readiness.",
    dimensions: {
      structure,
      methodology,
      literature,
      clarity,
      contribution,
      ethics,
    },
    dimension_notes: {
      structure: checklist.has_abstract && checklist.has_introduction ? "Core narrative sections are present but still need polish." : "Important structural sections are missing or not clearly labeled.",
      methodology: checklist.has_methodology ? "Methodology is partially visible; strengthen implementation and evaluation details." : "Methodology is not clearly articulated for rigorous review.",
      literature: checklist.has_references ? "References appear present, but novelty positioning should be sharpened." : "Reference coverage is insufficient for submission readiness.",
      clarity: "Writing is understandable overall but can improve with tighter claim-to-evidence flow.",
      contribution: "Potential contribution exists, but evidence and framing should be strengthened.",
      ethics: checklist.has_limitations ? "Ethics/limitations signals are present but can be expanded." : "Add explicit limitations and risk analysis expected by many venues.",
    },
    strengths: [
      "The manuscript addresses a meaningful problem with potential practical value.",
      "The current draft contains enough content to proceed with iterative refinement.",
      "A clear revision path exists through structured reviewer checkpoints.",
    ],
    weaknesses: [
      "Several high-impact review criteria appear under-specified.",
      "Submission readiness is reduced by missing/unclear sections and evidence details.",
    ],
    findings,
    related_references: [],
    venue_fit: {
      score: clampScore(overallScore - 5),
      notes: `Current fit for ${venue || "the selected venue"} is moderate and depends on addressing major methodological and literature gaps before submission.`,
      suggestions: [
        "Consider workshop venues or tracks focused on preliminary work if timelines are tight.",
      ],
    },
    checklist,
    rewrite_suggestions: [
      {
        section: "Abstract",
        original_issue: "High-level summary is missing or does not include quantified outcomes.",
        rewrite_tip: "Use 4 sentences: problem, method, setup, and top quantitative result.",
      },
      {
        section: "Methodology",
        original_issue: "Pipeline and assumptions are not explicit enough for reproducibility.",
        rewrite_tip: "Add algorithm/system overview, dataset details, and precise experimental protocol.",
      },
    ],
    fallback_note: `Generated using local heuristic fallback due to provider error: ${providerError}`,
    requested_dimensions: Array.isArray(dimensions) ? dimensions : [],
  };
}

function providerEnabled(provider) {
  if (provider === "anthropic") return !!anthropicClient;
  if (provider === "ollama") return !!OLLAMA_MODEL;
  if (provider === "gemini") return !!GEMINI_API_KEY;
  if (provider === "openai") return !!OPENAI_API_KEY;
  return false;
}

async function callAnthropic(userMessage, systemPrompt, maxTokens) {
  if (!anthropicClient) {
    throw new Error("Anthropic provider is not configured.");
  }

  const response = await anthropicClient.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  const textBlocks = response.content.filter((b) => b.type === "text");
  return textBlocks.map((b) => b.text).join("\n");
}

async function callOllama(userMessage, systemPrompt, maxTokens) {
  if (!OLLAMA_MODEL) {
    throw new Error("Ollama provider is not configured. Set OLLAMA_MODEL.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: "json",
        options: {
          temperature: 0.15,
          num_predict: maxTokens,
        },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama HTTP ${response.status}`);
    }

    const body = await response.json();
    return body?.message?.content || "";
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(userMessage, systemPrompt, maxTokens) {
  if (!GEMINI_API_KEY) {
    throw new Error("Gemini provider is not configured. Set GEMINI_API_KEY.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        GEMINI_MODEL
      )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userMessage}` }] }],
          generationConfig: {
            temperature: 0.15,
            maxOutputTokens: maxTokens,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini HTTP ${response.status}: ${errText.slice(0, 300)}`);
    }

    const body = await response.json();
    const parts = body?.candidates?.[0]?.content?.parts || [];
    return parts.map((p) => p?.text || "").join("\n");
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAI(userMessage, systemPrompt, maxTokens) {
  if (!OPENAI_API_KEY) {
    throw new Error("OpenAI provider is not configured. Set OPENAI_API_KEY.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: OPENAI_MODEL,
        temperature: 0.15,
        max_output_tokens: maxTokens,
        text: {
          format: {
            type: "json_object",
          },
        },
        input: [
          { role: "system", content: [{ type: "input_text", text: systemPrompt }] },
          { role: "user", content: [{ type: "input_text", text: userMessage }] },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI HTTP ${response.status}: ${errText.slice(0, 300)}`);
    }

    const body = await response.json();
    return body?.output_text || "";
  } finally {
    clearTimeout(timer);
  }
}

async function callAiWithFallback(userMessage, systemPrompt, maxTokens) {
  const order = getProviderOrder();
  const errors = [];

  for (const provider of order) {
    if (!providerEnabled(provider)) {
      continue;
    }

    try {
      if (provider === "ollama") {
        const text = await callOllama(userMessage, systemPrompt, maxTokens);
        return { provider, text };
      }

      if (provider === "gemini") {
        const text = await callGemini(userMessage, systemPrompt, maxTokens);
        return { provider, text };
      }

      if (provider === "openai") {
        const text = await callOpenAI(userMessage, systemPrompt, maxTokens);
        return { provider, text };
      }

      if (provider === "anthropic") {
        const text = await callAnthropic(userMessage, systemPrompt, maxTokens);
        return { provider, text };
      }
    } catch (err) {
      errors.push(`${provider}: ${err.message}`);
      // In forced provider mode, fail immediately without trying others.
      if (AI_PROVIDER !== "auto") break;
    }
  }

  throw new Error(
    `No AI provider succeeded. Configure OLLAMA_MODEL (local), OPENAI_API_KEY, GEMINI_API_KEY, or ANTHROPIC_API_KEY. Details: ${errors.join(
      " | "
    )}`
  );
}

async function analyzeWithRAG(paperText, domain, venue, dimensions, paperTitle, ragContext) {
  const userMessage = `Analyze this research paper for pre-submission review.

TARGET DOMAIN: ${domain}
TARGET VENUE: ${venue}
REVIEW DIMENSIONS REQUESTED: ${dimensions.join(", ")}
${paperTitle ? `PAPER TITLE: ${paperTitle}` : ""}

RETRIEVED RAG EVIDENCE:
${ragContext || "No external evidence was retrieved. Use cautious reviewer priors and clearly flag uncertainty."}

PAPER CONTENT:
${paperText.length > 8000 ? paperText.substring(0, 8000) + "\n...[content truncated to 8000 chars]" : paperText}

Please:
1. Use web search to find 3-5 highly relevant recent papers in this domain that should be cited
2. Search for the specific review criteria and expectations for: ${venue}
3. Check if any claims in the paper need verification against current literature
4. Provide a thorough structured review following the JSON schema exactly`;

  let provider;
  let parsed;

  try {
    const aiResult = await callAiWithFallback(userMessage, SYSTEM_PROMPT, 4096);
    provider = aiResult.provider;
    parsed = extractJsonObject(aiResult.text, "Failed to parse review response. Please try again.");
  } catch (err) {
    if (!LOCAL_FALLBACK_ENABLED) {
      throw err;
    }

    provider = "local-fallback";
    parsed = buildLocalFallbackReview(paperText, domain, venue, dimensions, paperTitle, err.message);
  }

  // Normalize score to be realistic
  if (parsed.overall_score) {
    parsed.overall_score = clampScore(parsed.overall_score);
  }

  if (parsed.confidence) {
    parsed.confidence = clampScore(parsed.confidence);
  }

  parsed.related_references = Array.isArray(parsed.related_references)
    ? parsed.related_references.slice(0, 10)
    : [];
  parsed.findings = Array.isArray(parsed.findings) ? parsed.findings.slice(0, 12) : [];
  parsed._provider = provider;

  return parsed;
}

async function generateImprovementPlan(reviewData, paperText) {
  const prompt = `Based on this peer review result, generate a prioritized improvement action plan.

REVIEW SUMMARY:
- Overall score: ${reviewData.overall_score}/100
- Verdict: ${reviewData.verdict}
- Critical findings: ${reviewData.findings?.filter((f) => f.severity === "critical").length || 0}
- Major findings: ${reviewData.findings?.filter((f) => f.severity === "major").length || 0}

FINDINGS:
${reviewData.findings?.map((f) => `[${f.severity.toUpperCase()}] ${f.title}: ${f.description}`).join("\n") || ""}

Return ONLY a JSON object:
{
  "estimated_revision_time": "string (e.g., '2-3 weeks')",
  "priority_actions": [
    {
      "priority": integer,
      "action": "string",
      "effort": "Low | Medium | High",
      "impact": "Low | Medium | High",
      "finding_refs": ["F1", "F2"]
    }
  ],
  "revision_roadmap": [
    {
      "phase": "Phase 1 (Week 1)",
      "tasks": ["string", "string"]
    }
  ]
}`;

  try {
    const { text } = await callAiWithFallback(prompt, "Return valid JSON only.", 1400);
    return extractJsonObject(text, "Failed to parse improvement plan.");
  } catch {
    return null;
  }
}

module.exports = { analyzeWithRAG, generateImprovementPlan, getAiRuntimeStatus };
