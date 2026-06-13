#!/usr/bin/env bash
# Pull the latest code, then build + install + launch the dev build on the phone over
# Wi-Fi (adb wireless debugging). One command for a fresh dev/test cycle.
#
# Usage:
#   ./scripts/dev-wireless.sh                       # pull, then reuse last wireless endpoint
#   ./scripts/dev-wireless.sh 192.168.50.89:43027   # pull, then connect to this IP:PORT
#   NO_BUILD=1 ./scripts/dev-wireless.sh            # skip the native rebuild
#   PULL_BASE=main ./scripts/dev-wireless.sh        # rebase the current branch onto origin/main first
#
# Works from any branch:
#   - branch tracks a remote -> pull --rebase --autostash from its upstream
#   - branch has no upstream -> build as-is (just fetch; no pull, no error)
#
# (Adapted from PenguinSlide — git-pull wrapper around wireless-run.sh.)

set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(git -C "$HERE" rev-parse --show-toplevel)"
GIT() { git -C "$REPO_ROOT" "$@"; }

BRANCH="$(GIT rev-parse --abbrev-ref HEAD)"
echo "==> Fetching origin (branch: $BRANCH) ..."
GIT fetch --quiet origin || echo "    (fetch failed — continuing with local code)"

if [ -n "${PULL_BASE:-}" ]; then
    echo "==> Rebasing '$BRANCH' onto origin/$PULL_BASE ..."
    GIT pull --rebase --autostash origin "$PULL_BASE"
elif GIT rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
    echo "==> Pulling latest into '$BRANCH' from its upstream ..."
    GIT pull --rebase --autostash
else
    echo "==> '$BRANCH' has no upstream — building it as-is (no pull)."
    echo "    To pull mainline instead: 'git checkout main', or 'PULL_BASE=main $0'."
fi

echo "==> Building dev build + deploying to phone over Wi-Fi ..."
exec "$HERE/wireless-run.sh" "$@"
