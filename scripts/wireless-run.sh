#!/usr/bin/env bash
# Build + install + launch the RapLyrics dev build on a phone over Wi-Fi
# (adb wireless debugging), then serve Metro over the network.
#
# Usage:
#   ./scripts/wireless-run.sh                       # reuse last endpoint (or mDNS auto-discover)
#   ./scripts/wireless-run.sh 192.168.50.89:43027   # connect to a specific IP:PORT and remember it
#   NO_BUILD=1 ./scripts/wireless-run.sh            # skip the native rebuild, just start Metro + relaunch
#
# Pairing is one-time:  adb pair <ip>:<pairPort> <code>  (from the Wireless debugging screen).
# The CONNECT ip:port can change after a reboot / toggling Wireless debugging — when it
# does, grab the new one from Settings > Developer options > Wireless debugging and pass it.
#
# This is the PenguinSlide wireless workflow adapted for Expo: the gradle build + adb install
# step is replaced by `expo run:android --device`, which builds the dev client, installs it
# over the same wireless adb link, launches it, and starts the Metro bundler.

set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
cd "$ROOT"

export ANDROID_HOME="${ANDROID_HOME:-/home/pi/Android/Sdk}"
ADB="$ANDROID_HOME/platform-tools/adb"
STATE_FILE="$HERE/.last-wireless-endpoint"
PKG="dev.copt.templeofhiphop"

# Android Gradle tooling needs a supported JDK; the machine default (26) is too new.
if [ -z "${JAVA_HOME:-}" ] && [ -d /usr/lib/jvm/java-21-openjdk ]; then
    export JAVA_HOME=/usr/lib/jvm/java-21-openjdk
fi

# 1. Resolve the endpoint: explicit arg wins; else auto-discover (avahi/adb mDNS,
#    falling back to the last-known endpoint) via find-phone.sh.
ENDPOINT="${1:-}"
if [ -z "$ENDPOINT" ]; then
    ENDPOINT="$("$HERE/find-phone.sh" || true)"
fi
if [ -z "$ENDPOINT" ]; then
    echo "No endpoint found. Turn ON Settings > Developer options > Wireless debugging"
    echo "on the phone (then it's auto-discovered), or pass it: $0 <ip>:<port>"
    exit 1
fi

# 2. Connect (idempotent — already-connected is fine).
"$ADB" connect "$ENDPOINT" >/dev/null
if ! "$ADB" devices | grep -q "^$ENDPOINT[[:space:]]*device$"; then
    echo "Could not reach $ENDPOINT. If the phone rebooted, the port changed —"
    echo "grab the new ip:port from the Wireless debugging screen and pass it as an arg."
    exit 1
fi
echo "$ENDPOINT" > "$STATE_FILE"
echo "Connected: $ENDPOINT"

# 3a. NO_BUILD: just relaunch the installed dev build and start Metro.
if [ "${NO_BUILD:-0}" = "1" ]; then
    echo "Relaunching $PKG on $ENDPOINT (no rebuild) ..."
    "$ADB" -s "$ENDPOINT" shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1 || true
    exec npx expo start --dev-client
fi

# 3b. Build the dev client, install over Wi-Fi, launch, and start Metro.
echo "Building + installing dev build on $ENDPOINT ..."
exec npx expo run:android --device "$ENDPOINT"
