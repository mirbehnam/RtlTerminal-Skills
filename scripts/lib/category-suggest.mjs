const RULES = [
  {
    category: "browser-automation",
    keywords: ["browser", "playwright", "puppeteer", "selenium", "webdriver", "headless", "scrape", "web testing", "website"]
  },
  {
    category: "desktop-automation",
    keywords: ["desktop", "electron", "macos", "windows", "linux", "accessibility", "native app", "ffi"]
  },
  {
    category: "documents-pdf",
    keywords: ["pdf", "ocr", "document conversion", "fillable form"]
  },
  {
    category: "office-productivity",
    keywords: ["docx", "pptx", "xlsx", "word document", "powerpoint", "excel", "spreadsheet", "office", "newsletter", "email", "calendar", "communication", "comms", "faq"]
  },
  {
    category: "image-processing",
    keywords: ["image", "poster", "canvas", "art", "gif", "illustration", "photo", "graphic"]
  },
  {
    category: "ui-ux-design",
    keywords: ["ui", "ux", "design", "figma", "theme", "typography", "layout", "style", "visual direction"]
  },
  {
    category: "video-multimedia",
    keywords: ["video", "hyperframes", "remotion", "motion", "slideshow", "media", "ffmpeg", "animation"]
  },
  {
    category: "audio-processing",
    keywords: ["audio", "speech", "transcri", "voice", "sound"]
  },
  {
    category: "data-analysis",
    keywords: ["data analysis", "notebook", "pandas", "tabular", "analytics"]
  },
  {
    category: "web-development",
    keywords: ["frontend", "react", "next.js", "css", "html", "web app", "full-stack"]
  },
  {
    category: "code-quality",
    keywords: ["test", "qa", "quality", "lint", "code review", "bug"]
  },
  {
    category: "devops",
    keywords: ["deploy", "ci", "docker", "kubernetes", "infrastructure", "release"]
  },
  {
    category: "security",
    keywords: ["security", "vulnerab", "threat", "secure coding"]
  },
  {
    category: "research",
    keywords: ["research", "source gathering", "synthesis", "investigation"]
  },
  {
    category: "ai-ml",
    keywords: ["machine learning", "llm", "embedding", "inference", "model api"]
  },
  {
    category: "databases",
    keywords: ["database", "sql", "postgres", "sqlite", "migration"]
  },
  {
    category: "system-administration",
    keywords: ["shell", "process", "operating system", "system administration", "environment"]
  },
  {
    category: "agent-development",
    keywords: ["mcp", "agent", "skill", "plugin"]
  },
  {
    category: "utilities",
    keywords: ["utility", "helper", "converter"]
  }
];

function matches(haystack, keyword) {
  return haystack.includes(keyword.toLowerCase());
}

export function suggestCategory({ name = "", description = "", tags = [], categoryIds = new Set(), existingCategory = null }) {
  if (existingCategory && categoryIds.has(existingCategory)) {
    return {
      category: existingCategory,
      confidence: "existing",
      score: 100,
      reason: "Candidate already has a valid category."
    };
  }

  const nameText = String(name).toLowerCase();
  const tagText = (tags || []).join(" ").toLowerCase();
  const descriptionText = String(description).toLowerCase();
  const scores = [];

  for (const rule of RULES) {
    if (!categoryIds.has(rule.category)) continue;
    let score = 0;
    const matched = [];
    for (const keyword of rule.keywords) {
      if (matches(nameText, keyword)) {
        score += 4;
        matched.push(keyword);
      } else if (matches(tagText, keyword)) {
        score += 2;
        matched.push(keyword);
      } else if (matches(descriptionText, keyword)) {
        score += 1;
        matched.push(keyword);
      }
    }
    if (score > 0) scores.push({ category: rule.category, score, matched });
  }

  scores.sort((a, b) => b.score - a.score || a.category.localeCompare(b.category, "en"));
  if (scores.length === 0 || scores[0].score < 4) {
    return {
      category: null,
      confidence: "low",
      score: scores[0]?.score ?? 0,
      reason: "No category keyword scored high enough."
    };
  }
  if (scores.length > 1 && scores[1].score === scores[0].score) {
    return {
      category: null,
      confidence: "ambiguous",
      score: scores[0].score,
      reason: `Ambiguous category match: ${scores
        .filter((entry) => entry.score === scores[0].score)
        .map((entry) => entry.category)
        .join(", ")}.`
    };
  }

  return {
    category: scores[0].category,
    confidence: scores[0].score >= 6 ? "high" : "medium",
    score: scores[0].score,
    reason: `Matched: ${[...new Set(scores[0].matched)].join(", ")}.`
  };
}
