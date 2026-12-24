//! Per-application playback. Never change a sink, capture stream, or routing link here.
use crate::util::{ok, sh};
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::sync::Mutex;
use std::time::Duration;

#[derive(Default)]
struct App {
    label: String,
    owners: Vec<u64>,
    streams: Vec<Stream>,
}

struct Stream {
    index: u64,
    pct: u64,
    muted: bool,
    playing: bool,
}

// Hold a preset only for the lifetime of the open app. A new browser tab should
// inherit the last setting without fighting changes made elsewhere to existing tabs.
#[derive(Default)]
struct Preset {
    owners: Vec<u64>,
    pct: Option<u64>,
    mute: Option<bool>,
}

static PRESETS: Mutex<BTreeMap<String, Preset>> = Mutex::new(BTreeMap::new());

fn key(name: &str) -> String {
    let lower = name.to_lowercase();
    let raw = lower.trim_end_matches(".exe").trim_end_matches(".desktop");
    match raw {
        "com.t3tools.t3code" | "t3 code" => "t3code",
        "lilin-desktop" => "lilin",
        "vivaldi-stable" | "vivaldi-bin" => "vivaldi",
        "org.mozilla.firefox" => "firefox",
        "com.spotify.client" => "spotify",
        "com.discordapp.discord" => "discord",
        _ => raw,
    }
    .to_owned()
}

fn label(id: &str, name: &str) -> String {
    match id {
        "t3code" => "T3 Code".into(),
        "lilin" => "Lilin".into(),
        "cs2" => "Counter-Strike 2".into(),
        "vivaldi" => "Vivaldi".into(),
        "firefox" => "Firefox".into(),
        "spotify" => "Spotify".into(),
        "discord" => "Discord".into(),
        "pengvin" => "PengVIn Launcher".into(),
        "pengvin-title" => "GTA VI".into(),
        _ => {
            let mut chars = name.chars();
            chars.next().map(|c| c.to_uppercase().collect::<String>() + chars.as_str()).unwrap_or_default()
        }
    }
}

fn owner(pid: u64, windows: &BTreeMap<u64, String>) -> Option<&str> {
    let mut current = pid;
    for _ in 0..8 {
        if let Some(name) = windows.get(&current) {
            return Some(name);
        }
        let stat = std::fs::read_to_string(format!("/proc/{current}/stat")).ok()?;
        current = stat.rsplit_once(')')?.1.split_whitespace().nth(1)?.parse().ok()?;
        if current <= 1 {
            break;
        }
    }
    None
}

fn group(windows: &[Value], inputs: &[Value]) -> BTreeMap<String, App> {
    let mut apps = BTreeMap::<String, App>::new();
    let mut pids = BTreeMap::new();
    for w in windows {
        let (Some(class), Some(pid)) = (w["class"].as_str(), w["pid"].as_u64()) else { continue };
        if class.is_empty() || w["mapped"] == false || pid < 2 {
            continue;
        }
        let id = key(class);
        let app = apps.entry(id.clone()).or_default();
        app.label = label(&id, class);
        app.owners.push(pid);
        pids.insert(pid, id);
    }
    for input in inputs {
        let Some(index) = input["index"].as_u64() else { continue };
        let props = &input["properties"];
        let prop = |k: &str| props[k].as_str().unwrap_or("").trim();
        let bin = prop("application.process.binary");
        let name = prop("application.name");
        if !prop("node.link-group").is_empty()
            || prop("node.name").starts_with("ember_")
            || matches!(bin, "pipewire" | "wireplumber" | "pw-loopback" | "easyeffects" | "pw-play" | "pw-cat")
            || (bin.is_empty() && name.is_empty())
        {
            continue;
        }
        let pid = prop("application.process.id").parse().ok();
        let matched = pid.and_then(|pid| owner(pid, &pids));
        let fallback = if name.is_empty() { bin } else { name };
        // A Chromium/Electron helper can have a generic binary name. Prefer
        // its window's process tree, but don't absorb a CLI player into its terminal.
        let id = matched
            .filter(|id| !matches!(*id, "alacritty" | "kitty" | "foot" | "wezterm"))
            .map(str::to_owned)
            .or_else(|| {
                [name, prop("application.id"), bin]
                    .into_iter()
                    .map(key)
                    .find(|id| !id.is_empty() && apps.get(id).is_some_and(|app| !app.owners.is_empty()))
            })
            .unwrap_or_else(|| key(fallback));
        let app = apps.entry(id.clone()).or_default();
        if app.label.is_empty() {
            app.label = label(&id, fallback);
        }
        let pct = input["volume"]
            .as_object()
            .into_iter()
            .flat_map(|m| m.values())
            .filter_map(|v| v["value_percent"].as_str()?.trim_end_matches('%').trim().parse::<u64>().ok())
            .max()
            .unwrap_or(100);
        app.streams.push(Stream { index, pct, muted: input["mute"] == true, playing: input["corked"] != true });
    }
    apps
}

/// A native PipeWire app may name itself only on its client, leaving the stream anonymous.
fn unnamed_client(input: &Value) -> Option<u64> {
    let client = &input["client"];
    let index = client.as_u64().or_else(|| client.as_str()?.parse().ok())?;
    input["properties"]["application.process.id"].is_null().then_some(index)
}

fn name_from_clients(inputs: &mut [Value], clients: &[Value]) {
    for input in inputs {
        let Some(index) = unnamed_client(input) else { continue };
        let Some(client) = clients.iter().find(|c| c["index"].as_u64() == Some(index)) else { continue };
        let Some(props) = input["properties"].as_object_mut() else { continue };
        for key in ["application.name", "application.id", "application.process.binary", "application.process.id"] {
            if let Some(value) = client["properties"].get(key) {
                props.entry(key).or_insert_with(|| value.clone());
            }
        }
    }
}

fn snapshot() -> Option<BTreeMap<String, App>> {
    let windows = sh(&["hyprctl", "-j", "clients"], Duration::from_secs(2));
    let windows: Vec<Value> = serde_json::from_str(&windows).unwrap_or_default();
    let inputs = sh(&["pactl", "-f", "json", "list", "sink-inputs"], Duration::from_secs(2));
    let mut inputs: Vec<Value> = serde_json::from_str(&inputs).ok()?;
    if inputs.iter().any(|input| unnamed_client(input).is_some()) {
        let clients = sh(&["pactl", "-f", "json", "list", "clients"], Duration::from_secs(2));
        name_from_clients(&mut inputs, &serde_json::from_str::<Vec<Value>>(&clients).unwrap_or_default());
    }
    Some(group(&windows, &inputs))
}

fn current(preset: &Preset, app: &App) -> bool {
    app.owners.iter().any(|pid| preset.owners.contains(pid))
}

pub fn list() -> Value {
    let Some(apps) = snapshot() else { return json!({"err":"Audio service unavailable"}) };
    let settings = PRESETS.lock().unwrap();
    let rows: Vec<_> = apps
        .iter()
        .map(|(id, app)| {
            let preset = settings.get(id).filter(|p| current(p, app));
            let n = app.streams.len();
            let muted = app.streams.iter().filter(|s| s.muted).count();
            let pct = app.streams.iter().map(|s| s.pct).max().or_else(|| preset.and_then(|p| p.pct));
            json!({"id":id, "name":app.label, "count":n, "playing":app.streams.iter().any(|s| s.playing),
               "pct":pct, "muted": if n == 0 { preset.and_then(|p| p.mute).unwrap_or(false) } else { muted == n },
               "mixed":muted > 0 && muted < n, "pending": n == 0 && preset.is_some()})
        })
        .collect();
    json!({"apps":rows})
}

fn apply(index: u64, pct: Option<u64>, mute: Option<bool>) -> bool {
    let id = index.to_string();
    let vol_ok = pct.is_none_or(|v| ok(&["pactl", "set-sink-input-volume", &id, &format!("{v}%")]));
    let mute_ok = mute.is_none_or(|v| ok(&["pactl", "set-sink-input-mute", &id, if v { "1" } else { "0" }]));
    vol_ok && mute_ok
}

pub fn change(arg: &Value) -> Value {
    let id = arg["app"].as_str().unwrap_or("");
    let pct = arg["pct"].as_u64().filter(|v| *v <= 100);
    let mute = arg["mute"].as_bool();
    if id.is_empty() || pct.is_some() == mute.is_some() {
        return json!({"ok":false,"err":"Invalid app adjustment"});
    }
    let mut settings = PRESETS.lock().unwrap();
    let Some(mut apps) = snapshot() else { return json!({"ok":false,"err":"Audio service unavailable"}) };
    let Some(app) = apps.remove(id) else { return json!({"ok":false,"err":"App closed"}) };
    if !app.owners.is_empty() {
        let preset = settings.entry(id.to_owned()).or_default();
        if !current(preset, &app) {
            *preset = Preset::default();
        }
        preset.owners.clone_from(&app.owners);
        preset.pct = pct.or(preset.pct);
        preset.mute = mute.or(preset.mute);
    }
    let mut success = true;
    for stream in &app.streams {
        success &= apply(stream.index, pct, mute);
    }
    if success { json!({"ok":true}) } else { json!({"ok":false,"err":"Playback changed. Try again."}) }
}

pub fn started(index: u64) {
    let mut settings = PRESETS.lock().unwrap();
    if settings.is_empty() {
        return;
    }
    let Some(apps) = snapshot() else { return };
    settings.retain(|id, preset| {
        let Some(app) = apps.get(id).filter(|app| current(preset, app)) else { return false };
        if app.streams.iter().any(|s| s.index == index) && !apply(index, preset.pct, preset.mute) {
            eprintln!("ember-pad: couldn't apply playback preset to input {index}");
        }
        true
    });
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn group_tabs_inherit_window_identity_and_skip_loopbacks() {
        let windows = json!([{"class":"vivaldi-stable","pid":77},{"class":"com.t3tools.T3Code","pid":88}]);
        let inputs = json!([
            {"index":21,"properties":{"application.name":"Chromium","application.process.id":"77"}},
            {"index":22,"mute":true,"volume":{"mono":{"value_percent":"0%"}},"properties":{"application.name":"Vivaldi"}},
            {"index":23,"properties":{"application.name":"Wire","node.link-group":"loopback-123"}},
            {"index":24,"properties":{"application.name":"Discord","target.object":"speakers"}}
        ]);
        let grouped = group(windows.as_array().unwrap(), inputs.as_array().unwrap());
        assert_eq!(grouped.len(), 3);
        assert!(grouped["t3code"].streams.is_empty());
        assert_eq!(grouped["vivaldi"].streams.len(), 2);
        assert_eq!(grouped["vivaldi"].streams[1].pct, 0);
        let preset = Preset { owners: vec![77], ..Default::default() };
        assert!(current(&preset, &grouped["vivaldi"]));
        assert!(!current(&preset, &grouped["t3code"]));
        assert_eq!(change(&json!({"app":"bad","pct":999}))["ok"], false);
    }

    #[test]
    fn anonymous_stream_belongs_to_its_client() {
        let windows = json!([{"class":"pengvin","pid":77},{"class":"pengvin-title","pid":88}]);
        let mut inputs = json!([
            {"index":31,"client":"30","properties":{"node.name":"pengvin-audio"}},
            {"index":32,"client":"29","properties":{"node.name":"bus.out"}},
            {"index":33,"properties":{"node.name":"magi_voice.out"}}
        ]);
        let clients = json!([
            {"index":29,"properties":{"application.name":"pipewire","application.process.binary":"pipewire","application.process.id":"5"}},
            {"index":30,"properties":{"application.name":"pengvin","application.process.binary":"pengvin","application.process.id":"88"}}
        ]);
        let inputs = inputs.as_array_mut().unwrap();
        name_from_clients(inputs, clients.as_array().unwrap());
        let grouped = group(windows.as_array().unwrap(), inputs);
        assert_eq!(grouped.len(), 2);
        assert_eq!(grouped["pengvin-title"].streams[0].index, 31);
        assert_eq!(grouped["pengvin-title"].label, "GTA VI");
        assert!(grouped["pengvin"].streams.is_empty());
    }
}
