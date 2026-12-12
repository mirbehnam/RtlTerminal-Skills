import { fetchJson } from "./http.mjs";
import { githubRepoPath } from "./skill-source.mjs";

// Fingerprints are review signals only. Release asset URLs are mutable and are
// never handed to the catalogue installer or used to grant admission.
export async function getReleaseObservation(source, limits, request = fetchJson) {
  const { json: data } = await request(`https://api.github.com/repos/${githubRepoPath(source.repository)}/releases/latest`, {
    allowedHosts: ["api.github.com"], timeoutMs: limits.timeoutMs, maxBytes: 512 * 1024, useGitHubToken: true
  });
  if (!Number.isSafeInteger(data?.id) || data.id < 1 ||
      typeof data.tag_name !== "string" || !/^[a-zA-Z0-9._-]{1,100}$/.test(data.tag_name)) {
    throw new Error("Missing or invalid release metadata.");
  }
  const assets = (Array.isArray(data.assets) ? data.assets : []).filter((asset) =>
    typeof asset?.name === "string" && /^[a-zA-Z0-9._-]{1,200}\.zip$/.test(asset.name)).map((asset) => {
    if (!Number.isSafeInteger(asset.id) || asset.id < 1 || !Number.isSafeInteger(asset.size) || asset.size < 1 ||
        !/^sha256:[a-f0-9]{64}$/.test(asset.digest ?? "")) throw new Error("Release ZIP lacks a verified API fingerprint.");
    return { id: asset.id, name: asset.name, size: asset.size, digest: asset.digest };
  }).sort((a, b) => a.id - b.id);
  if (!assets.length) throw new Error("No ZIP in the latest release.");
  return { id: data.id, tag: data.tag_name, assets };
}
