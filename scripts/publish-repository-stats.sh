#!/usr/bin/env bash
set -euo pipefail

bundle=$1
parent=${2:-}
ref=refs/heads/data/repository-stats
node scripts/repository-stats.mjs --verify "$bundle"

index_dir=$(mktemp -d)
trap 'rm -f -- "$GIT_INDEX_FILE"; rmdir -- "$index_dir"' EXIT
export GIT_INDEX_FILE="$index_dir/index"
for file in repository-stats.json repository-stats.sha256 schemas/repository-stats.schema.json; do
  oid=$(git hash-object -w --no-filters -- "$bundle/$file")
  git update-index --add --cacheinfo "100644,$oid,$file"
done
tree=$(git write-tree)
parents=()
if [[ -n "$parent" ]]; then
  if [[ "$tree" == "$(git rev-parse "$parent^{tree}")" ]]; then
    echo "Published statistics are unchanged."
    exit 0
  fi
  parents=(-p "$parent")
fi
commit=$(git commit-tree "$tree" "${parents[@]}" -m 'chore(stats): refresh GitHub repository statistics')
git push origin "$commit:$ref"
