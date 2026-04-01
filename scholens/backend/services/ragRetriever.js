const SEMANTIC_SCHOLAR_API = "https://api.semanticscholar.org/graph/v1/paper/search";

function compactText(input, max = 320) {
  if (!input) return "";
  const normalized = String(input).replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 1)}…`;
}

function dedupeByTitle(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = (item.title || "").toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildVenueKeywords(venue) {
  const normalized = String(venue || "").toLowerCase();
  const map = [
    {
      key: "neurips",
      standards: [
        "NeurIPS paper submission guidelines",
        "NeurIPS reproducibility checklist",
        "NeurIPS ethics review guidance",
      ],
    },
    {
      key: "icml",
      standards: [
        "ICML author guidelines",
        "ICML reproducibility statement requirements",
        "ICML ethics policy"
      ],
    },
    {
      key: "cvpr",
      standards: [
        "CVPR author guidelines",
        "CVPR supplementary material policy",
        "CVPR reproducibility and ethics expectations",
      ],
    },
    {
      key: "nature",
      standards: [
        "Nature formatting guide for submissions",
        "Nature reporting summary requirements",
        "Nature data availability statement policy",
      ],
    },
    {
      key: "acm",
      standards: [
        "ACM paper template requirements",
        "ACM artifact review and badges",
        "ACM ethics and plagiarism policy",
      ],
    },
    {
      key: "ieee",
      standards: [
        "IEEE manuscript guidelines",
        "IEEE data and code sharing expectations",
        "IEEE references and citation policy",
      ],
    },
  ];

  const venueMatch = map.find((entry) => normalized.includes(entry.key));
  if (venueMatch) return venueMatch.standards;

  return [
    `${venue} paper submission guidelines`,
    `${venue} reviewer criteria`,
    `${venue} reproducibility checklist`,
  ];
}

async function safeJsonFetch(url, timeoutMs = 9000, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Scholens/1.1",
        ...headers,
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCrossrefStandard(keyword) {
  const url = `https://api.crossref.org/works?rows=1&sort=relevance&query.title=${encodeURIComponent(keyword)}`;
  const json = await safeJsonFetch(url);
  const first = json?.message?.items?.[0];
  if (!first) return null;

  return {
    title: first.title?.[0] || keyword,
    source: first.publisher || "Crossref",
    year: first.issued?.["date-parts"]?.[0]?.[0] || null,
    snippet: compactText(first.abstract?.replace(/<[^>]+>/g, "") || first.container-title?.[0] || ""),
    url: first.URL || null,
  };
}

async function fetchVenueStandards(venue) {
  const keywords = buildVenueKeywords(venue).slice(0, 3);
  const results = await Promise.allSettled(keywords.map((kw) => fetchCrossrefStandard(kw)));

  const standards = results
    .filter((r) => r.status === "fulfilled" && r.value)
    .map((r) => r.value);

  return dedupeByTitle(standards).slice(0, 4);
}

function deriveLiteratureQuery(domain, paperTitle, paperText) {
  if (paperTitle && paperTitle.trim().length > 10) {
    return `${paperTitle.trim()} ${domain}`;
  }

  const firstSentence = (paperText || "").split(/[.?!]\s+/)[0] || "";
  const compactSentence = compactText(firstSentence, 100);
  return `${domain} ${compactSentence}`.trim();
}

async function fetchRelatedPapers(domain, paperTitle, paperText) {
  const query = deriveLiteratureQuery(domain, paperTitle, paperText);
  const params = new URLSearchParams({
    query,
    limit: "6",
    fields: "title,year,venue,url,abstract,authors,citationCount",
  });

  const json = await safeJsonFetch(`${SEMANTIC_SCHOLAR_API}?${params.toString()}`);
  const papers = (json?.data || []).map((p) => ({
    title: p.title || "Untitled",
    authors: (p.authors || []).slice(0, 4).map((a) => a.name).filter(Boolean).join(", "),
    year: p.year || null,
    venue: p.venue || "Unknown venue",
    citationCount: p.citationCount || 0,
    snippet: compactText(p.abstract, 360),
    url: p.url || null,
  }));

  return dedupeByTitle(papers).slice(0, 5);
}

function buildRagContext({ venue, domain, standards, relatedPapers }) {
  const lines = [];
  lines.push(`Target venue: ${venue}`);
  lines.push(`Target domain: ${domain}`);
  lines.push("\nVenue standards and policy references:");

  if (!standards.length) {
    lines.push("- No standards could be fetched. Use generic top-tier scholarly submission expectations.");
  } else {
    standards.forEach((s, idx) => {
      lines.push(
        `- [S${idx + 1}] ${s.title} (${s.year || "n/a"}, ${s.source})${s.url ? ` - ${s.url}` : ""}`
      );
      if (s.snippet) lines.push(`  Context: ${s.snippet}`);
    });
  }

  lines.push("\nRelated literature to compare against:");
  if (!relatedPapers.length) {
    lines.push("- No related papers could be fetched. Use internal reviewer judgement for novelty/literature gap checks.");
  } else {
    relatedPapers.forEach((p, idx) => {
      lines.push(
        `- [R${idx + 1}] ${p.title} (${p.year || "n/a"}, ${p.venue}, citations: ${p.citationCount || 0})${p.url ? ` - ${p.url}` : ""}`
      );
      if (p.snippet) lines.push(`  Abstract summary: ${p.snippet}`);
    });
  }

  return lines.join("\n");
}

async function retrieveRagEvidence({ domain, venue, paperTitle, paperText }) {
  const [standardsResult, papersResult] = await Promise.allSettled([
    fetchVenueStandards(venue),
    fetchRelatedPapers(domain, paperTitle, paperText),
  ]);

  const standards = standardsResult.status === "fulfilled" ? standardsResult.value : [];
  const relatedPapers = papersResult.status === "fulfilled" ? papersResult.value : [];

  return {
    standards,
    relatedPapers,
    contextText: buildRagContext({ venue, domain, standards, relatedPapers }),
    retrievalMeta: {
      standardsCount: standards.length,
      relatedPapersCount: relatedPapers.length,
      partialFailure: standardsResult.status === "rejected" || papersResult.status === "rejected",
      generatedAt: new Date().toISOString(),
    },
  };
}

module.exports = { retrieveRagEvidence };
