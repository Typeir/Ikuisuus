#!/usr/bin/env bash
# Runs on the build machine: checks out the private labs submodule with the read-only deploy key.
set -euo pipefail

REPO="Typeir/ikuisuus-labs"
GITHUB_HOST_KEY="github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl"

# Stops with an error when the key is required, else leaves the folder empty.
without_key() {
  if [ "${LABS_REQUIRED:-0}" = "1" ]; then
    echo "::error::LABS_DEPLOY_KEY is empty" >&2
    exit 1
  fi
  echo "labs: no key; the tests that read the labs pages are skipped"
  exit 0
}

[ -n "${LABS_DEPLOY_KEY:-}" ] || without_key

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

printf '%s\n' "$LABS_DEPLOY_KEY" | tr -d '\r' > "$work/key"
chmod 600 "$work/key"
printf '%s\n' "$GITHUB_HOST_KEY" > "$work/known_hosts"

GIT_SSH_COMMAND="ssh -i $work/key -o IdentitiesOnly=yes -o UserKnownHostsFile=$work/known_hosts -o StrictHostKeyChecking=yes" \
  git -c "url.git@github.com:$REPO.insteadOf=https://github.com/$REPO" \
  submodule update --init --depth 1 src/labs

echo "labs: $(find src/labs -name '*.mdx' | wc -l) pages"
