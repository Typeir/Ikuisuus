#!/usr/bin/env bash
# Runs on the build machine: copies rendered OG cards from the host before a build and back after a deploy.
set -euo pipefail

: "${DEPLOY_HOST:?DEPLOY_HOST is not set}"
: "${DEPLOY_USER:?DEPLOY_USER is not set}"

REMOTE="$DEPLOY_USER@$DEPLOY_HOST:apps/ikuisuus/shared/og-cards/"
LOCAL=".cache/og-cards"
MARKER=".cache/og-cards.pulled"
ONLY_CARDS=(--include='*/' --include='*.jpg' --exclude='*')

# Copies the host's cards to the build and marks the time, so cards the build renders are newer.
pull() {
  mkdir -p "$LOCAL"
  rsync -az "${ONLY_CARDS[@]}" "$REMOTE" "$LOCAL/" || echo "cards: pull failed; the build renders the missing cards" >&2
  touch "$MARKER"
  echo "cards: $(find "$LOCAL" -name '*.jpg' | wc -l) from the host"
}

# Tells how many cards the build rendered and how many it reused.
report() {
  local total rendered
  [ -f "$MARKER" ] || return 0
  total="$(find "$LOCAL" -name '*.jpg' | wc -l)"
  rendered="$(find "$LOCAL" -name '*.jpg' -newer "$MARKER" | wc -l)"
  echo "cards: $rendered rendered, $((total - rendered)) kept from the host"
}

# Makes the host's cards equal to the build's.
push() {
  report
  [ -n "$(find "$LOCAL" -name '*.jpg' -print -quit)" ] || { echo "cards: none to push" >&2; exit 1; }
  rsync -az --delete-after "${ONLY_CARDS[@]}" "$LOCAL/" "$REMOTE"
}

case "${1:-}" in
  pull) pull ;;
  push) push ;;
  *) echo "usage: cards.sh pull|push" >&2; exit 1 ;;
esac
