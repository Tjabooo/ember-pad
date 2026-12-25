# ember-pad

[![CI](https://github.com/Tjabooo/ember-pad/actions/workflows/ci.yml/badge.svg)](https://github.com/Tjabooo/ember-pad/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/Tjabooo/ember-pad?include_prereleases&sort=semver)](https://github.com/Tjabooo/ember-pad/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A tablet mixing board for Discord calls and desktop audio. A single Rust binary serves the deck over the LAN, even to an iPad mini running iOS 9.

![Mixer on a 1024×768 tablet with a sample Discord call](assets/control.png)

## Features

- **Mixer** puts screen share, camera, mute, deafen, VPN, Lilin, T3 Code and Save clip beside the faders. Adjust each person from 0 to 200% or mute them locally. Each screen share you're watching gets its own fader and mute. Both show the same percentage as Discord, and with Vencord's VolumeBooster on they go as high as its sliders do (400% at the default 2x). Tap an avatar for more controls. Mute silences the desktop mic for every app and sets Discord's mute to match. When there are no other callers, the faders control Game, Voice, Media and FX.
- **[Apps](assets/apps.png)** uses the same vertical faders and mute buttons as Mixer, with up to six apps per page. Multiple playback streams from one app move together. For silent windows, choose a level or mute in advance. The deck applies it when PipeWire reports a new stream while the app stays open. These presets live in memory and clear on a deck restart.
- **Voice** includes channel switching, soundboard and status controls.
- **Game** shows CS2 scores, round and bomb status, Leetify stats and live performance from MangoHud.
- **Clips** lets you keep, trash or send recent clips to the voice channel’s text chat.
- **Deck** reads your custom buttons from `deck.toml`.
- **More** includes bus controls and **Stream · OBS** for scenes, stream privacy, stream mic, health and Twitch clips via [magi-overlay](https://github.com/Tjabooo/magi-overlay).
- The deck follows [PATTERN](https://github.com/Tjabooo/pattern) using `~/.config/pattern/current/palette.json`. Changes arrive automatically. Without a palette it uses Ember.
- Full-screen overlays show the bomb timer, match alerts or an idle clock with the current song.

## Install

Needs Rust 1.85+, PipeWire (`pactl`) with JSON support, Hyprland (`hyprctl`) and GNU `timeout` on the desktop. Launching Lilin and T3 Code uses `systemd-run --user`, `gtk-launch` and the installed `lilin-desktop.desktop` and `t3code.desktop` entries.

```sh
git clone https://github.com/Tjabooo/ember-pad && cd ember-pad
./install.sh                                  # builds, installs ~/.local/bin/ember-pad, adds the user unit
systemctl --user enable --now ember-pad
ember-pad url                                 # open this address on the tablet
```

If a firewall runs on the desktop, allow the tablet only, for example `sudo ufw allow from <tablet-ip> to any port 7790 proto tcp`.

On the tablet: open the URL, Share → Add to Home Screen, then start it from the home screen (full screen, no browser bars). Guided Access and Auto-Lock off keep it on the deck.

## Usage

```
ember-pad [serve]   run the HTTP server (what the service does)
ember-pad url       print the tablet URL, including the access key
```

Discord tiles need Discord started with `--remote-debugging-port=9223` (bound to loopback). Without it they show "discord offline".

For the exact bomb timer, add a CS2 game state integration file (`csgo/cfg/gamestate_integration_ember_pad.cfg`) that posts to `http://127.0.0.1:7790/gsi` with `buffer 0`, `throttle 0` and your pad key as the auth token, then restart CS2.

## Configuration

`~/.config/ember/pad.toml`, every key optional. See [`pad.example.toml`](pad.example.toml):

| Key | Default | What |
| --- | --- | --- |
| `bind` | `0.0.0.0:7790` | listen address |
| `discord_port` | `9223` | Discord's DevTools port |
| `overlay` | `127.0.0.1:7788` | magi-overlay (OBS, stream health, CS2) |
| `scenes` | 5 names | OBS scene buttons |
| `share_screen` / `side_screen` | first / second monitor | Hyprland outputs for Go Live |
| `mic` | `@DEFAULT_SOURCE@` | the source the mic state follows (the one `ember mic` mutes) |
| `custom_statuses` | 3 lines | custom status quick picks |

The access key lives in `~/.config/ember/pad.key` (created with mode 0600 on first start). The DECK tab reads `[[action]]` entries (`label`, `run`) from `~/.config/ember/deck.toml`.

Tiles that call other tools: `ember` (mic, mix, mode), `ember-vpn`, `ember-clip` / `clip-save` (clips), `wlopm`, `grim`, `wl-copy`, Mullvad. The audio bus sliders expect PipeWire sinks named `ember_game`, `ember_comms`, `ember_media` and `ember_fx`.

## How it works

- One thread-per-connection HTTP server (std only). Every route needs the key (query `k`, header `X-Pad-Key` or the `pad` cookie) and a private-network peer address.
- `GET /api/state` returns the core state and palette about once a second. The page keeps an NTP-style clock offset from the fastest round trip, so the bomb timer counts down in the desktop's time.
- `GET /api/apps` groups Hyprland windows and PipeWire playback streams by process and app identity. A `pactl subscribe` watcher handles new playback while other tabs are open.
- Discord is driven over the Chromium DevTools protocol: `discord.js` is injected into the client and clicks the same buttons you would (by aria label), reads voice state from Discord's own stores, and uploads clips through a hidden file input.
- The page is ES5 with no `fetch`, grid or arrow functions, because Safari 9 is the target.

## Tests

Run `cargo test --locked`. With Playwright and its browsers installed, run `node tests/mixer.cjs` and `ENGINE=webkit node tests/mixer.cjs` for tablet touch tests. These use simulated data and intercept all deck actions.

## License

MIT
