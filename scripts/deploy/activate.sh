#!/usr/bin/env bash
# Runs on the host as the app user: makes one copied release the live one, or restores the previous one.
set -euo pipefail

RELEASE_ID="${1:?usage: activate.sh <release id> <node version>}"
NODE_VERSION="${2:?usage: activate.sh <release id> <node version>}"

ROOT="${IKUISUUS_ROOT:-$HOME/apps/ikuisuus}"
RELEASE="$ROOT/releases/$RELEASE_ID"
ENV_FILE="$ROOT/shared/env"
UNIT="ikuisuus.service"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
KEEP_RELEASES=3
HEALTH_TRIES=30
STATIC_PROBE="/robots.txt"
DATABASE_PROBE="/api/vocations"
CGROUP_ROOT="${IKUISUUS_CGROUP_ROOT:-/sys/fs/cgroup}"

PREVIOUS_RELEASE=""
PREVIOUS_NODE=""
SWITCHED=0

export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"

# Stops with a message.
fail() {
  echo "activate: $*" >&2
  exit 1
}

# Refuses arguments that are not a plain name and a version number.
check_inputs() {
  [[ "$RELEASE_ID" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || fail "bad release id"
  [[ "$NODE_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "bad Node version"
}

# Checks everything the host and the release must already provide.
check_host() {
  [ -d "$RELEASE/.next" ] || fail "release $RELEASE_ID has no build output"
  [ -d "$RELEASE/node_modules/next" ] || fail "release $RELEASE_ID has no dependencies"
  [ -f "$ENV_FILE" ] || fail "missing $ENV_FILE; create it with the app's secrets, mode 600"
  [ "$(loginctl show-user "$(id -un)" -p Linger --value 2>/dev/null)" = "yes" ] ||
    fail "lingering is off for $(id -un); a root 'loginctl enable-linger' is a host change"
}

# Fails when a link inside the build output points nowhere.
check_links() {
  local broken
  [ -d "$RELEASE/.next/node_modules" ] || return 0
  broken="$(find "$RELEASE/.next/node_modules" -xtype l)"
  [ -z "$broken" ] || fail "dangling links in the release: $broken"
}

# Installs the pinned Node under the app root when it is not there, checking the published checksum.
ensure_node() {
  local name="node-v$NODE_VERSION-linux-x64" target="$ROOT/node/v$NODE_VERSION" work
  [ -x "$target/bin/node" ] && return 0
  work="$(mktemp -d)"
  curl -fsSL -o "$work/$name.tar.xz" "https://nodejs.org/dist/v$NODE_VERSION/$name.tar.xz"
  curl -fsSL -o "$work/SHASUMS256.txt" "https://nodejs.org/dist/v$NODE_VERSION/SHASUMS256.txt"
  (cd "$work" && grep " $name.tar.xz\$" SHASUMS256.txt | sha256sum -c - >/dev/null) ||
    fail "checksum mismatch for $name"
  mkdir -p "$ROOT/node"
  tar -xJf "$work/$name.tar.xz" -C "$ROOT/node"
  mv "$ROOT/node/$name" "$target"
  rm -rf "$work"
}

# Remembers what is live now, so a failed switch can go back to it.
remember_live() {
  if [ -L "$ROOT/current" ]; then
    PREVIOUS_RELEASE="$(basename "$(readlink "$ROOT/current")")"
  fi
  if [ -L "$ROOT/node/current" ]; then
    PREVIOUS_NODE="$(readlink "$ROOT/node/current")"
  fi
}

# Makes one release and one Node version live and restarts the service.
apply() {
  local release="$1" node="$2"
  ln -sfn "releases/$release" "$ROOT/current.next"
  mv -T "$ROOT/current.next" "$ROOT/current"
  ln -sfn "$node" "$ROOT/node/current"
  mkdir -p "$UNIT_DIR"
  if ! cmp -s "$ROOT/releases/$release/scripts/deploy/$UNIT" "$UNIT_DIR/$UNIT"; then
    cp "$ROOT/releases/$release/scripts/deploy/$UNIT" "$UNIT_DIR/$UNIT"
    systemctl --user daemon-reload
  fi
  systemctl --user enable "$UNIT" >/dev/null
  systemctl --user reset-failed "$UNIT" 2>/dev/null || true
  systemctl --user restart "$UNIT" || true
}

# Reads the port the server listens on from the environment file.
read_port() {
  local port
  port="$(grep -E '^PORT=' "$ENV_FILE" | tail -n 1 | cut -d= -f2 | tr -d '"'"'"' \r' || true)"
  echo "${port:-3000}"
}

# Tells whether the server answers and its database-backed list holds at least one record.
probe() {
  local base="http://127.0.0.1:$1" records
  curl -fsS -o /dev/null --max-time 10 "$base$STATIC_PROBE" 2>/dev/null || return 1
  records="$(curl -fsS --max-time 30 "$base$DATABASE_PROBE" 2>/dev/null | tr -d ' \r\n')" || return 1
  [ -n "$records" ] && [ "$records" != "[]" ]
}

# Waits until the probe passes on the loopback address.
healthy() {
  local port
  port="$(read_port)"
  for _ in $(seq 1 "$HEALTH_TRIES"); do
    if probe "$port"; then
      return 0
    fi
    sleep 1
  done
  return 1
}

# Goes back to what was live before the switch and deletes the release that failed.
restore() {
  SWITCHED=0
  if [ -z "$PREVIOUS_RELEASE" ] || [ "$PREVIOUS_RELEASE" = "$RELEASE_ID" ]; then
    echo "activate: $RELEASE_ID failed and there is no earlier release" >&2
    return 0
  fi
  apply "$PREVIOUS_RELEASE" "${PREVIOUS_NODE:-v$NODE_VERSION}"
  rm -rf "${ROOT:?}/releases/$RELEASE_ID"
  if healthy; then
    echo "activate: $RELEASE_ID failed; restored $PREVIOUS_RELEASE" >&2
  else
    echo "activate: $RELEASE_ID failed and $PREVIOUS_RELEASE did not come back either" >&2
  fi
}

# Restores the previous release when the script stops for any reason after the switch.
on_exit() {
  local code=$?
  if [ "$SWITCHED" -eq 1 ]; then
    restore
    [ "$code" -ne 0 ] || code=1
  fi
  exit "$code"
}

# Switches to the new release and goes back when it does not come up.
switch_release() {
  remember_live
  trap on_exit EXIT
  SWITCHED=1
  apply "$RELEASE_ID" "v$NODE_VERSION"
  healthy || fail "$RELEASE_ID did not answer"
  SWITCHED=0
  echo "activate: $RELEASE_ID is live"
}

# Prints the memory limits the kernel applies to the service, and warns when a limit is missing or unreadable.
report_memory() {
  local group high max current
  group="$CGROUP_ROOT$(systemctl --user show "$UNIT" -p ControlGroup --value 2>/dev/null || true)"
  high="$(cat "$group/memory.high" 2>/dev/null || echo unknown)"
  max="$(cat "$group/memory.max" 2>/dev/null || echo unknown)"
  current="$(cat "$group/memory.current" 2>/dev/null || echo unknown)"
  echo "activate: memory high=$high max=$max current=$current"
  if [[ ! "$high" =~ ^[0-9]+$ ]] || [[ ! "$max" =~ ^[0-9]+$ ]]; then
    echo "activate: the memory limits in $UNIT are not confirmed" >&2
  fi
}

# Deletes old releases, keeping the newest few, the live one and the one before it.
prune_releases() {
  local name
  ls -1t "$ROOT/releases" | tail -n "+$((KEEP_RELEASES + 1))" | while IFS= read -r name; do
    if [ "$name" != "$RELEASE_ID" ] && [ "$name" != "$PREVIOUS_RELEASE" ]; then
      rm -rf "${ROOT:?}/releases/$name"
    fi
  done
}

# Deletes dependency sets that no remaining release links to.
prune_dependencies() {
  local deps used
  [ -d "$ROOT/shared/deps" ] || return 0
  used="$(find "$ROOT/releases" -mindepth 2 -maxdepth 2 -name node_modules -type l -exec readlink {} \;)"
  for deps in "$ROOT/shared/deps"/*/; do
    deps="$(basename "$deps")"
    grep -q "/deps/$deps/" <<<"$used" || rm -rf "${ROOT:?}/shared/deps/$deps"
  done
}

# Runs every step in order.
main() {
  check_inputs
  check_host
  check_links
  ensure_node
  switch_release
  report_memory
  prune_releases
  prune_dependencies
}

main
