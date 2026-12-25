# Changelog

All notable changes to this project are listed here ([Keep a Changelog](https://keepachangelog.com), [SemVer](https://semver.org)).

## [Unreleased]

- Added a PATTERN-aware mixing board with per-person Discord faders, Game/Voice balance and quick access to call controls, VPN, clips, Lilin and T3 Code.
- Added Apps for grouped playback volume and mute, including presets for open apps that have yet to play sound.
- Mute on the Mixer now silences the desktop mic for every app, not just Discord, and works while Discord is closed.
- Fixed Apps missing the sound of programs that only name themselves on their PipeWire client (native games such as PengVIn), so their fader and mute did nothing.
- Added a fader and mute on the Mixer for each screen share you're watching, separate from that person's voice.
- Fixed the deck losing the call when it connected to Discord while a stream was popped out into its own window.
- Faders for people and screen shares now follow Vencord's VolumeBooster (up to 400% at 2x) and show the same percentage as Discord's own sliders.
- Moved OBS and Twitch controls to More and fixed Discord volume at 0% appearing as 100%.

## [0.1.0] - 2026-11-16

- First release.
