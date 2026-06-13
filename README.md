# RapLyrics (templeOfHiphop)

A simple cross-platform (Android + iOS) text editor for rap lyrics, with the ability
to attach **YouTube videos or local audio files** to each song and **loop a section**
(A-B) so you can write and practice over a beat.

Built with **Expo (React Native + TypeScript)** and `expo-router`.

## Features

- Song list + full-screen lyrics editor with **autosave** (SQLite, offline).
- Attach **multiple beats per song**: YouTube links (no API key) and local audio files.
- **A-B section loop** _and_ full-track loop — works for both YouTube and local audio.
- Pick any attached beat as the active one; loop points are saved per beat.
- Phase 2 (planned): auto loop-detection for local audio (BPM/bar-aligned).

## Stack

| Concern | Library |
|---|---|
| Navigation | `expo-router` |
| Storage | `expo-sqlite` (`lib/db.ts`) |
| Local audio + looping | `expo-audio` (`components/player/LocalBeatPlayer.tsx`) |
| YouTube embed | `react-native-youtube-iframe` (`components/player/YouTubeBeatPlayer.tsx`) |
| Local file import | `expo-document-picker` |

## Develop

```bash
npm install
npm start          # Metro + QR code — open in Expo Go on Android or iPhone
```

- **Android (emulator/USB):** `npm run android`
- **iOS:** open in **Expo Go** on an iPhone (no Mac needed). Real builds via EAS later.
- All dependencies run in **Expo Go**, so the fastest loop is `npm start` → scan QR.

> Build note: the machine's default JDK (26) is too new for Android Gradle tooling.
> Native builds use **JDK 21** — the scripts set `JAVA_HOME=/usr/lib/jvm/java-21-openjdk`
> automatically. `ANDROID_HOME` defaults to `~/Android/Sdk`.

## Wireless Android testing (ADB over Wi-Fi)

Adapted from the PenguinSlide workflow. Builds the dev client, installs it to a phone
over Wi-Fi, launches it, and serves Metro — no USB cable.

**One-time pairing** (per device): on the phone, Settings → Developer options →
**Wireless debugging** → *Pair device with pairing code*, then:

```bash
~/Android/Sdk/platform-tools/adb pair <ip>:<pairPort> <code>
```

**Every day:**

```bash
./scripts/wireless-run.sh            # auto-discover (mDNS) or reuse last device, build + run
./scripts/wireless-run.sh <ip>:<port>   # target a specific endpoint (and remember it)
./scripts/deploy.sh                  # interactive: auto-reconnect, else pick from a menu
./scripts/dev-wireless.sh            # git pull first, then build + run
NO_BUILD=1 ./scripts/wireless-run.sh # skip the native rebuild, just relaunch + Metro
```

The CONNECT port rotates after a reboot or toggling Wireless debugging — grab the new
`ip:port` from the Wireless debugging screen and pass it once.

| Script | Role |
|---|---|
| `scripts/find-phone.sh` | discover the wireless-debug endpoint (avahi mDNS / `adb mdns`), TCP-verified |
| `scripts/wireless-run.sh` | connect → `expo run:android --device` (build + install + Metro) |
| `scripts/dev-wireless.sh` | git pull/rebase, then `wireless-run.sh` |
| `scripts/deploy.sh` | interactive device menu, then deploy |

## Troubleshooting

**Expo Go shows "Failed to download remote update" (red screen).**
The phone can't reach the Metro dev server to download the JS bundle — almost always a
firewall blocking port **8081**. On this Arch box `firewalld` is active and the Wi-Fi
adapter (`wlan0`) lives in the **`home`** zone, which doesn't open 8081 by default:

```bash
sudo firewall-cmd --zone=home --add-port=8081/tcp --permanent
sudo firewall-cmd --reload
```

Then re-scan the QR. To confirm the phone can reach Metro, open
`http://<your-LAN-ip>:8081/status` in the phone's browser — it should print
`packager-status:running`. (Find your LAN ip with `ip -4 addr show wlan0`.)

If you can't/won't touch the firewall, use a cloud tunnel instead (no LAN access needed):

```bash
npx expo start --tunnel        # first run offers to install @expo/ngrok
```

If Expo Go still refuses to load, make sure the **Expo Go app is up to date** — it must
support this project's Expo SDK. If it's too old, run a dev build via
`./scripts/wireless-run.sh` instead.

## Project layout

```
app/                 expo-router screens (index = song list, song/[id] = editor)
components/          LyricsEditor, MediaPanel, LoopPlayer, ABLoopBar, player/*
lib/                 db, types, theme, youtube/time/useInterval helpers
scripts/             wireless Android testing
```
