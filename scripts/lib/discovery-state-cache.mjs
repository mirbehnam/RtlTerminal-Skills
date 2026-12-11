export function isValidDiscoveryState(state) {
  return Boolean(
    state &&
      typeof state === "object" &&
      !Array.isArray(state) &&
      state.schemaVersion === 2 &&
      Number.isInteger(state.runCounter) &&
      state.runCounter >= 0 &&
      state.sources &&
      typeof state.sources === "object" &&
      !Array.isArray(state.sources)
  );
}

export function selectDiscoveryState({ repositoryState = null, cachedState = null }) {
  const repositoryValid = isValidDiscoveryState(repositoryState);
  const cacheValid = isValidDiscoveryState(cachedState);

  if (!repositoryValid && !cacheValid) {
    return {
      state: null,
      source: "none",
      reason: "No valid repository or cached discovery state was available."
    };
  }
  if (!cacheValid) {
    return {
      state: repositoryState,
      source: "repository",
      reason: "Cached state is missing or invalid; keeping the repository branch state."
    };
  }
  if (!repositoryValid) {
    return {
      state: cachedState,
      source: "cache",
      reason: "Repository state is missing or invalid; using the cached state."
    };
  }
  if (cachedState.runCounter > repositoryState.runCounter) {
    return {
      state: cachedState,
      source: "cache",
      reason: `Cached runCounter ${cachedState.runCounter} is newer than repository runCounter ${repositoryState.runCounter}.`
    };
  }
  return {
    state: repositoryState,
    source: "repository",
    reason: `Repository runCounter ${repositoryState.runCounter} is newer than or equal to cached runCounter ${cachedState.runCounter}.`
  };
}
