import crypto from "node:crypto";

const RULES = [
  {
    id: "remote-pipe-shell",
    severity: "high",
    message: "Pipes a remote download directly into a shell.",
    test: /(?:curl|wget)[^\n|]{0,240}\|\s*(?:sh|bash|zsh)\b/i
  },
  {
    id: "remote-pipe-powershell",
    severity: "high",
    message: "Pipes a remote download into PowerShell execution.",
    test: /(?:Invoke-WebRequest|iwr|irm|curl)[^\n|]{0,240}\|\s*(?:iex|Invoke-Expression)\b/i
  },
  {
    id: "encoded-execution",
    severity: "high",
    message: "Decodes encoded content and passes it to an execution primitive.",
    test: /(?:base64\s+-d|FromBase64String|atob\s*\()[^\n]{0,240}(?:eval|exec|Invoke-Expression)/i
  },
  {
    id: "powershell-encoded-command",
    severity: "high",
    message: "Uses an encoded PowerShell command.",
    test: /powershell(?:\.exe)?[^\n]{0,80}-(?:enc|encodedcommand)\s+/i
  },
  {
    id: "destructive-command",
    severity: "high",
    message: "Contains a potentially destructive filesystem command.",
    test: /(?:\brm\s+-rf\s+(?:\/|~|\$HOME)|\bmkfs(?:\.|\s)|\bdd\s+if=|Remove-Item[^\n]*-Recurse[^\n]*-Force[^\n]*(?:C:\\|~))/i
  },
  {
    id: "credential-access",
    severity: "high",
    message: "Reads known credential or private-key locations.",
    test: /(?:~\/\.ssh|\.aws\/credentials|id_rsa|security find-generic-password|Get-Content[^\n]*(?:\.ssh|credentials))/i
  },
  {
    id: "token-exfiltration",
    severity: "high",
    message: "Combines environment enumeration with a network request.",
    test: /(?:printenv|Get-ChildItem\s+Env:|env\b)[^\n]{0,160}\|\s*(?:curl|nc|Invoke-WebRequest|iwr)/i
  },
  {
    id: "execution-policy-bypass",
    severity: "high",
    message: "Attempts to bypass PowerShell execution policy.",
    test: /Set-ExecutionPolicy[^\n]*(?:Bypass|Unrestricted)/i
  },
  {
    id: "privilege-escalation",
    severity: "medium",
    message: "References privilege escalation or elevated execution.",
    test: /(?:\bsudo\b|Start-Process[^\n]*-Verb\s+RunAs|\brunas\b)/i
  },
  {
    id: "private-network-target",
    severity: "medium",
    message: "Targets localhost, a private network address or a metadata endpoint.",
    test: /(?:https?:\/\/)?(?:localhost|127\.0\.0\.1|0\.0\.0\.0|169\.254\.169\.254|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})/i
  },
  {
    id: "dynamic-code-execution",
    severity: "medium",
    message: "Uses a dynamic code execution primitive.",
    test: /(?:\beval\s*\(|new Function\s*\(|\bchild_process\.(?:exec|spawn)\b|\bos\.system\s*\(|subprocess\.(?:run|call|Popen)\b[^\n]*shell\s*=\s*True)/i
  },
  {
    id: "network-download",
    severity: "low",
    message: "Downloads content from the network.",
    test: /(?:curl|wget|Invoke-WebRequest|iwr)\s+(?:-[^\s]+\s+)*https?:\/\//i
  },
  {
    id: "generic-recursive-delete",
    severity: "low",
    message: "Uses a recursive delete command.",
    test: /\brm\s+-rf\b/i
  }
];

const MAX_FINDINGS = 300;
export const SCANNER_RULES_HASH = `sha256:${crypto
  .createHash("sha256")
  .update(
    JSON.stringify(
      RULES.map((rule) => ({
        id: rule.id,
        severity: rule.severity,
        message: rule.message,
        source: rule.test.source,
        flags: rule.test.flags
      }))
    )
  )
  .digest("hex")}`;

function lineNumberAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function isScript(path) {
  return /(?:^|\/)scripts\//i.test(path) || /\.(py|js|mjs|cjs|ts|tsx|sh|bash|zsh|ps1|bat|cmd|rb|go|rs|java|cs)$/i.test(path);
}

function isTest(path) {
  return /(?:^|\/)(?:tests?|fixtures?)\//i.test(path) || /\.(?:test|spec)\.[^.]+$/i.test(path);
}

function isDoc(path) {
  return /\.(md|mdx)$/i.test(path) || path === "SKILL.md";
}

export function scanTextFile(path, text) {
  const findings = [];
  const script = isScript(path);
  for (const rule of RULES) {
    if (rule.id === "private-network-target" && !script) continue;
    if (rule.id === "dynamic-code-execution" && !script) continue;
    if (rule.id === "network-download" && !script) continue;
    if (rule.id === "generic-recursive-delete" && script) continue;
    const match = rule.test.exec(text);
    if (!match) continue;
    let severity = rule.severity;
    if (rule.id === "credential-access") {
      severity = isDoc(path) ? "low" : isTest(path) ? "medium" : "high";
    }
    findings.push({
      rule: rule.id,
      severity,
      file: path,
      line: lineNumberAt(text, match.index),
      message: rule.message
    });
    if (findings.length >= MAX_FINDINGS) break;
  }
  return findings;
}

export function scanSkill({ entryPointText, textFiles = [], coverage = {} }) {
  const files = [{ path: "SKILL.md", text: entryPointText }, ...textFiles.filter((file) => file.path !== "SKILL.md").sort((a, b) => a.path.localeCompare(b.path, "en"))];
  const findings = [];
  let scannedBytes = 0;
  let processedFiles = 0;
  const scope = [];
  let findingsTruncated = false;
  for (const file of files) {
    if (findings.length >= MAX_FINDINGS) {
      findingsTruncated = true;
      break;
    }
    const bytes = Buffer.byteLength(file.text, "utf8");
    scannedBytes += bytes;
    processedFiles += 1;
    scope.push(file.path);
    findings.push(...scanTextFile(file.path, file.text));
  }
  if (findings.length > MAX_FINDINGS) findings.length = MAX_FINDINGS;
  if (findings.length >= MAX_FINDINGS) findingsTruncated = true;
  const summary = { info: 0, low: 0, medium: 0, high: 0, critical: 0 };
  for (const finding of findings) summary[finding.severity] += 1;

  const totalFiles = coverage.totalFiles ?? files.length;
  const eligibleFiles = coverage.eligibleFiles ?? files.length;
  const binaryFiles = coverage.binaryFiles ?? 0;
  const unsupportedFiles = coverage.unsupportedFiles ?? 0;
  const oversizedFiles = coverage.oversizedFiles ?? 0;
  const skippedFiles = coverage.skippedFiles ?? 0;
  const incomplete = findingsTruncated || processedFiles < eligibleFiles;
  const coverageReport = {
    totalFiles,
    eligibleFiles,
    scannedFiles: processedFiles,
    skippedFiles,
    binaryFiles,
    unsupportedFiles,
    oversizedFiles,
    findingsTruncated,
    incomplete,
    complete: !incomplete
  };
  return {
    status: incomplete ? "partial" : "completed",
    findings,
    summary,
    scannedFiles: processedFiles,
    scannedBytes,
    scope: [...new Set(scope)].sort(),
    rulesVersion: "1",
    rulesHash: SCANNER_RULES_HASH,
    coverage: coverageReport,
    incomplete,
    complete: !incomplete
  };
}

export function hasBlockingFindings(summary) {
  return (summary?.critical || 0) > 0 || (summary?.high || 0) > 0;
}

export { RULES };
