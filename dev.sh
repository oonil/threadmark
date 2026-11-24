#!/usr/bin/env bash
set -eu

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

# Give each npm job a process group so cleanup also stops its watcher.
set -m
pids=()

cleanup() {
  for pid in "${pids[@]}"; do
    kill -TERM -- "-$pid" 2>/dev/null || true
  done
  for pid in "${pids[@]}"; do
    wait "$pid" 2>/dev/null || true
  done
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

(cd backend && exec npm run dev) &
pids+=("$!")
(cd frontend && exec npm run dev) &
pids+=("$!")

# macOS ships Bash 3.2, which does not support wait -n.
while true; do
  for pid in "${pids[@]}"; do
    if ! kill -0 "$pid" 2>/dev/null; then
      wait "$pid"
      exit 0
    fi
  done
  sleep 1
done
