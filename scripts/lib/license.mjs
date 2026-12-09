import { sha256 } from "./manifest.mjs";

const MAX_LICENSE_BYTES = 512 * 1024;

function normalizeText(text) {
  return text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .toLowerCase();
}

function normalizeSpdx(spdx) {
  return String(spdx || "")
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-")
    .replace(/-only$/, "")
    .replace(/-or-later$/, "")
    .replace(/\+$/, "");
}

/**
 * Detect a small set of common SPDX licenses from license text.
 * This is evidence-based text matching, not legal advice.
 */
export function detectLicense(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(String(input), "utf8");
  if (buffer.byteLength > MAX_LICENSE_BYTES) {
    return { detectedSpdx: null, confidence: "none", reason: "License file exceeds analysis limit." };
  }
  const raw = buffer.toString("utf8");
  const text = normalizeText(raw);
  const compact = text.replace(/\s+/g, " ");

  const rules = [
    {
      spdx: "Apache-2.0",
      markers: ["apache license", "version 2.0", "apache-2.0"],
      requires: ["apache license"],
      confidence: "high"
    },
    {
      spdx: "MIT",
      markers: ["mit license", "spdx-license-identifier: mit"],
      fallback: ["permission is hereby granted, free of charge", "the software is provided \"as is\""],
      confidence: "high"
    },
    {
      spdx: "BSD-3-Clause",
      markers: ["bsd 3-clause", "spdx-license-identifier: bsd-3-clause"],
      fallback: ["redistribution and use in source and binary forms", "neither the name of", "contributors"],
      confidence: "high"
    },
    {
      spdx: "BSD-2-Clause",
      markers: ["bsd 2-clause", "spdx-license-identifier: bsd-2-clause"],
      fallback: ["redistribution and use in source and binary forms", "this list of conditions and the following disclaimer"],
      confidence: "medium"
    },
    {
      spdx: "ISC",
      markers: ["isc license", "spdx-license-identifier: isc"],
      fallback: ["permission to use, copy, modify, and/or distribute this software for any purpose with or without fee"],
      confidence: "high"
    },
    {
      spdx: "GPL-3.0",
      markers: ["gnu general public license", "version 3"],
      requires: ["gnu general public license"],
      confidence: "high"
    },
    {
      spdx: "GPL-2.0",
      markers: ["gnu general public license", "version 2"],
      requires: ["gnu general public license"],
      confidence: "high"
    },
    {
      spdx: "AGPL-3.0",
      markers: ["gnu affero general public license", "version 3"],
      requires: ["gnu affero general public license"],
      confidence: "high"
    },
    {
      spdx: "LGPL-3.0",
      markers: ["gnu lesser general public license", "version 3"],
      requires: ["gnu lesser general public license"],
      confidence: "high"
    },
    {
      spdx: "MPL-2.0",
      markers: ["mozilla public license version 2.0", "mozilla public license, version 2.0"],
      confidence: "high"
    },
    {
      spdx: "Unlicense",
      markers: ["this is free and unencumbered software released into the public domain"],
      confidence: "high"
    },
    {
      spdx: "CC0-1.0",
      markers: ["cc0 1.0 universal", "creative commons zero"],
      confidence: "high"
    },
    {
      spdx: "CC-BY-4.0",
      markers: ["creative commons attribution 4.0", "cc by 4.0"],
      confidence: "medium"
    }
  ];

  for (const rule of rules) {
    const markerHit = (rule.markers || []).some((marker) => compact.includes(marker));
    const requiresHit = (rule.requires || []).every((marker) => compact.includes(marker));
    const fallbackHit = (rule.fallback || []).every((marker) => compact.includes(marker));
    if ((markerHit && requiresHit) || (rule.fallback && fallbackHit)) {
      return {
        detectedSpdx: rule.spdx,
        confidence: rule.confidence,
        reason: markerHit ? "SPDX or license-title marker found." : "License text pattern matched.",
        evidenceHash: sha256(buffer)
      };
    }
  }

  // Distinguish common GPL versions after the general patterns above.
  if (compact.includes("gnu general public license") && compact.includes("version 3")) {
    return { detectedSpdx: "GPL-3.0", confidence: "high", reason: "GPL version 3 text.", evidenceHash: sha256(buffer) };
  }
  if (compact.includes("gnu general public license") && compact.includes("version 2")) {
    return { detectedSpdx: "GPL-2.0", confidence: "high", reason: "GPL version 2 text.", evidenceHash: sha256(buffer) };
  }

  return { detectedSpdx: null, confidence: "none", reason: "No supported license text matched.", evidenceHash: sha256(buffer) };
}

export function licensesMatch(declared, detected) {
  if (!declared || !detected) return false;
  const left = normalizeSpdx(declared);
  const right = normalizeSpdx(detected);
  if (left === right) return true;
  if (left.startsWith("gpl-3") && right.startsWith("gpl-3")) return true;
  if (left.startsWith("gpl-2") && right.startsWith("gpl-2")) return true;
  if (left.startsWith("agpl-3") && right.startsWith("agpl-3")) return true;
  if (left.startsWith("lgpl-3") && right.startsWith("lgpl-3")) return true;
  return false;
}

export function verifyLicenseText({ declaredSpdx, text, path = null }) {
  const detected = detectLicense(text);
  const matched = licensesMatch(declaredSpdx, detected.detectedSpdx);
  return {
    status: matched ? "matched" : detected.detectedSpdx ? "mismatch" : "unknown",
    declaredSpdx: declaredSpdx ?? null,
    detectedSpdx: detected.detectedSpdx,
    confidence: detected.confidence,
    reason: detected.reason,
    evidenceHash: detected.evidenceHash,
    path
  };
}
