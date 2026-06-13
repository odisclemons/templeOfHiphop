#!/usr/bin/env bash
# RapLyrics — one-stop interactive deploy.
#
# On start it tries to reconnect to the LAST device you used. If that fails it scans
# the network and shows a menu of devices to pick from, connects, then builds +
# installs + launches the app on the phone over adb (Wi-Fi) and starts Metro.
#
# Usage:
#   ./scripts/deploy.sh                       # auto-connect last, else menu, then build + deploy
#   ./scripts/deploy.sh 192.168.50.89:43125   # skip discovery, use this endpoint
#   ./scripts/deploy.sh --pull                # git pull / fetch first (via dev-wireless.sh)
#   ./scripts/deploy.sh --no-build            # skip the native build, just relaunch + Metro
#
# Ties together: find-phone.sh (discovery), wireless-run.sh (build+install+launch),
# dev-wireless.sh (pull then deploy). Adapted from PenguinSlide.

set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$HERE"
export ANDROID_HOME="${ANDROID_HOME:-/home/pi/Android/Sdk}"
ADB="$ANDROID_HOME/platform-tools/adb"
STATE_FILE="$HERE/.last-wireless-endpoint"

DO_PULL=0
ARG_EP=""
for a in "$@"; do
    case "$a" in
        --pull)     DO_PULL=1 ;;
        --no-build) export NO_BUILD=1 ;;
        -h|--help)  sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
        --*)        echo "Unknown option: $a" >&2; exit 2 ;;
        *)          ARG_EP="$a" ;;
    esac
done

# A wireless endpoint looks like 1.2.3.4:5555; a USB serial does not.
is_wifi_ep() { [[ "$1" =~ ^[0-9]+(\.[0-9]+){3}:[0-9]+$ ]]; }

# True if a TCP connection to ip:port opens within ~1s (used to flag stale entries).
tcp_live() {
    local ip="${1%:*}" port="${1##*:}"
    timeout 1 bash -c "exec 3<>/dev/tcp/$ip/$port" 2>/dev/null
}

# Connect (if Wi-Fi) and report whether adb sees the target as an online "device".
connect_and_verify() {
    local ep="$1"
    [ -z "$ep" ] && return 1
    if is_wifi_ep "$ep"; then "$ADB" connect "$ep" >/dev/null 2>&1 || true; fi
    "$ADB" devices | awk -v e="$ep" 'NR>1 && $1==e && $2=="device"{ok=1} END{exit !ok}'
}

# Interactive picker. Prints the chosen IP:PORT to stdout; menu/prompts go to stderr.
choose_device() {
    local choice manual i e last status
    last="$(cat "$STATE_FILE" 2>/dev/null || true)"
    while true; do
        mapfile -t EPS < <("$HERE/find-phone.sh" --list 2>/dev/null)
        echo "" >&2
        if [ "${#EPS[@]}" -eq 0 ]; then
            echo "No devices found on the network." >&2
            echo "Turn ON Wireless debugging on the phone, then choose 'r' to rescan." >&2
        else
            echo "Devices found:" >&2
            i=1
            for e in "${EPS[@]}"; do
                if tcp_live "$e"; then status="online "; else status="offline"; fi
                if [ "$e" = "$last" ]; then echo "  $i) [$status] $e  (last used)" >&2
                else                        echo "  $i) [$status] $e" >&2; fi
                i=$((i + 1))
            done
        fi
        echo "  m) enter IP:PORT manually" >&2
        echo "  r) rescan" >&2
        echo "  q) quit" >&2
        read -rp "Select: " choice
        case "$choice" in
            q|Q) return 1 ;;
            r|R) continue ;;
            m|M) read -rp "IP:PORT> " manual; [ -n "$manual" ] && { echo "$manual"; return 0; } ;;
            '')  ;;
            *)   if [[ "$choice" =~ ^[0-9]+$ ]] && [ "$choice" -ge 1 ] && [ "$choice" -le "${#EPS[@]}" ]; then
                     echo "${EPS[$((choice - 1))]}"; return 0
                 else echo "Invalid choice." >&2; fi ;;
        esac
    done
}

ENDPOINT=""
[ -n "$ARG_EP" ] && ENDPOINT="$ARG_EP"

if [ -z "$ENDPOINT" ] && [ -f "$STATE_FILE" ]; then
    last="$(cat "$STATE_FILE")"
    echo "==> Trying last device: $last ..."
    if connect_and_verify "$last"; then
        echo "    Connected to $last."
        ENDPOINT="$last"
    else
        echo "    Could not reach $last — scanning for devices."
    fi
fi

if [ -z "$ENDPOINT" ]; then
    ENDPOINT="$(choose_device)" || { echo "No device selected. Exiting."; exit 1; }
fi

echo "==> Connecting to $ENDPOINT ..."
if ! connect_and_verify "$ENDPOINT"; then
    echo "Failed to connect to $ENDPOINT." >&2
    echo "If the phone rebooted/slept the port changed — pick again or pass a new ip:port." >&2
    exit 1
fi
is_wifi_ep "$ENDPOINT" && echo "$ENDPOINT" > "$STATE_FILE"
echo "    Connected."

if [ "$DO_PULL" = 1 ]; then
    exec "$HERE/dev-wireless.sh" "$ENDPOINT"
else
    exec "$HERE/wireless-run.sh" "$ENDPOINT"
fi
