import { isIP } from "node:net";

const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_REDIRECTS = 3;
const DEFAULT_RETRIES = 1;
const DEFAULT_USER_AGENT = "rtl-terminal-skills/0.2 (+https://github.com/mirbehnam/RtlTerminal-Skills)";

export const GITHUB_HOSTS = Object.freeze([
  "api.github.com",
  "raw.githubusercontent.com",
  "github.com",
  "objects.githubusercontent.com",
  "codeload.github.com"
]);

function isPrivateHostname(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".lan")) return true;
  if (host === "metadata.google.internal" || host === "metadata") return true;
  if (host === "0.0.0.0" || host === "[::]") return true;

  // Reject all IP literals. Public catalog/discovery URLs must use DNS names.
  const bareHost = host.replace(/^\[|\]$/g, "");
  if (isIP(bareHost) !== 0) return true;
  return false;
}

export function assertSafeUrl(rawUrl, allowedHosts = []) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }
  if (url.protocol !== "https:") throw new Error("Only HTTPS URLs are allowed.");
  if (url.username || url.password) throw new Error("URLs with embedded credentials are not allowed.");
  if (url.port && url.port !== "443") throw new Error("Only HTTPS port 443 is allowed.");
  if (isPrivateHostname(url.hostname)) {
    throw new Error(`Private, local or IP-literal host is not allowed: ${url.hostname}`);
  }
  if (allowedHosts.length > 0) {
    const hostname = url.hostname.toLowerCase();
    const allowed = allowedHosts.some((host) => hostname === host.toLowerCase());
    if (!allowed) throw new Error(`Host is not in the allowlist: ${url.hostname}`);
  }
  return url;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryDelay(attempt, response) {
  const retryAfter = response?.headers?.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.min(5000, Math.max(250, seconds * 1000));
    const date = Date.parse(retryAfter);
    if (Number.isFinite(date)) return Math.min(5000, Math.max(250, date - Date.now()));
  }
  return Math.min(4000, 400 * 2 ** attempt);
}

async function readBody(response, maxBytes) {
  const chunks = [];
  let bytes = 0;
  if (!response.body) return { buffer: Buffer.alloc(0), bytes: 0 };
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new Error(`Response exceeded maxBytes (${maxBytes}).`);
    }
    chunks.push(Buffer.from(value));
  }
  return { buffer: Buffer.concat(chunks), bytes };
}

/**
 * Fetch an HTTPS resource with SSRF guards, bounded size, redirect validation and limited retries.
 * No cookies, no redirects outside the allowlist, and no GitHub credentials sent to non-GitHub hosts.
 */
export async function boundedFetch(rawUrl, options = {}) {
  const {
    allowedHosts = [],
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxBytes = DEFAULT_MAX_BYTES,
    maxRedirects = DEFAULT_MAX_REDIRECTS,
    retries = DEFAULT_RETRIES,
    method = "GET",
    headers = {},
    useGitHubToken = false,
    userAgent = DEFAULT_USER_AGENT
  } = options;

  let current = assertSafeUrl(rawUrl, allowedHosts);
  let redirects = 0;
  let attempts = 0;

  while (true) {
    attempts += 1;
    const requestHeaders = {
      "User-Agent": userAgent,
      Accept: "application/json, text/plain, */*",
      ...headers
    };
    const token = useGitHubToken ? process.env.GITHUB_TOKEN || process.env.GH_TOKEN : null;
    if (token && current.hostname === "api.github.com") {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
    if (token && current.hostname !== "api.github.com") {
      delete requestHeaders.Authorization;
    }

    const response = await fetch(current, {
      method,
      headers: requestHeaders,
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs)
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      redirects += 1;
      if (redirects > maxRedirects) throw new Error("Too many redirects.");
      const location = response.headers.get("location");
      if (!location) throw new Error("Redirect response without a Location header.");
      await response.body?.cancel().catch(() => {});
      current = assertSafeUrl(new URL(location, current).toString(), allowedHosts);
      continue;
    }

    if (response.status === 429 || (response.status >= 500 && response.status <= 599)) {
      if (attempts <= retries) {
        await response.body?.cancel().catch(() => {});
        await sleep(retryDelay(attempts - 1, response));
        continue;
      }
    }

    let buffer = Buffer.alloc(0);
    let bytes = 0;
    if (method !== "HEAD" && response.status !== 304) {
      const body = await readBody(response, maxBytes);
      buffer = body.buffer;
      bytes = body.bytes;
    }

    return {
      ok: response.ok,
      status: response.status,
      headers: response.headers,
      url: current.toString(),
      buffer,
      bytes,
      redirects,
      attempts
    };
  }
}

export async function fetchJson(url, options = {}) {
  const result = await boundedFetch(url, {
    ...options,
    headers: { Accept: "application/json", ...(options.headers || {}) }
  });
  if (!result.ok) {
    throw new Error(`HTTP ${result.status} while fetching ${url}`);
  }
  try {
    return { ...result, json: JSON.parse(result.buffer.toString("utf8")) };
  } catch {
    throw new Error(`Invalid JSON from ${url}`);
  }
}

export async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (true) {
      const index = next;
      next += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, run));
  return results;
}
