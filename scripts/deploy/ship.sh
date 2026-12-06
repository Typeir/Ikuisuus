#!/usr/bin/env bash
# Runs on the build machine: checks the build, copies one release to the host over SSH and activates it.
set -euo pipefail

: "${DEPLOY_HOST:?DEPLOY_HOST is not set}"
: "${DEPLOY_USER:?DEPLOY_USER is not set}"
: "${RELEASE_ID:?RELEASE_ID is not set}"
: "${NODE_VERSION:?NODE_VERSION is not set}"

REMOTE="$DEPLOY_USER@$DEPLOY_HOST"
ROOT="apps/ikuisuus"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Refuses a release id or Node version that is not a plain name.
check_inputs() {
  [[ "$RELEASE_ID" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || { echo "ship: bad release id" >&2; exit 1; }
  [[ "$NODE_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "ship: bad Node version" >&2; exit 1; }
}

# Fails when the build holds no cards or a card count that differs from the library page count.
check_cards() {
  local cards pages
  cards="$(find .next/server/app/api/og -name '*.body' | wc -l)"
  pages="$(find .next/server/app/en/library -name '*.html' | wc -l)"
  if [ "$cards" -eq 0 ] || [ "$cards" -ne "$pages" ]; then
    echo "ship: $cards cards for $pages library pages" >&2
    exit 1
  fi
  echo "ship: $cards cards, $pages library pages"
}

# Rewrites the links Next leaves in .next/node_modules as relative, so they survive the copy.
relink_externals() {
  local link target
  [ -d .next/node_modules ] || return 0
  while IFS= read -r link; do
    target="$(readlink -f "$link")"
    [ -e "$target" ] || { echo "ship: dangling link $link" >&2; exit 1; }
    ln -sfn "$(realpath --relative-to="$(dirname "$link")" "$target")" "$link"
  done < <(find .next/node_modules -type l)
}

# Names the dependency set by lockfile and Node version.
dependency_id() {
  { cat package-lock.json; echo "$NODE_VERSION"; } | sha256sum | cut -c1-16
}

# Copies node_modules once per dependency set into a folder every release of that set shares.
copy_dependencies() {
  local deps="$ROOT/shared/deps/$1"
  if ssh "$REMOTE" "test -f '$deps/.complete'"; then
    echo "ship: dependencies $1 already on the host"
    return 0
  fi
  ssh "$REMOTE" "mkdir -p '$deps/node_modules'"
  rsync -az --delete node_modules/ "$REMOTE:$deps/node_modules/"
  ssh "$REMOTE" "touch '$deps/.complete'"
}

# Copies the release and links it to its dependency set.
copy_release() {
  local release="$ROOT/releases/$RELEASE_ID"
  ssh "$REMOTE" "mkdir -p '$release' '$ROOT/shared/og-cards'"
  rsync -az --delete --filter="merge $HERE/release.rsync-filter" ./ "$REMOTE:$release/"
  ssh "$REMOTE" "ln -sfn '../../shared/deps/$1/node_modules' '$release/node_modules'"
}

# Runs the activation script that came with the release.
activate() {
  ssh "$REMOTE" "bash '$ROOT/releases/$RELEASE_ID/scripts/deploy/activate.sh' '$RELEASE_ID' '$NODE_VERSION'"
}

# Stores the build's cards on the host; the release is live, so a failure only costs the next build time.
store_cards() {
  bash "$HERE/cards.sh" push || echo "ship: cards not stored on the host" >&2
}

# Runs every step in order.
main() {
  local deps
  check_inputs
  check_cards
  relink_externals
  deps="$(dependency_id)"
  copy_dependencies "$deps"
  copy_release "$deps"
  activate
  store_cards
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  main
fi
