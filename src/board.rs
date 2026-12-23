//! Desktop integration for the mixer. The tablet can select only these two launchers.
use crate::{home, read_trim, sh, util};
use serde_json::{Value, json};
use std::fs;
use std::sync::Mutex;
use std::time::Duration;

pub fn palette() -> Value {
    let path = home().join(".config/pattern/current/palette.json");
    let Some(p) = fs::read(path).ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()) else {
        return Value::Null;
    };
    json!({ "name": p["name"], "colors": p["colors"] })
}

fn window_address<'a>(windows: &'a Value, class: &str) -> Option<&'a str> {
    windows.as_array()?.iter().find_map(|w| {
        if w["class"] != class && w["initialClass"] != class {
            return None;
        }
        let address = w["address"].as_str()?;
        let digits = address.strip_prefix("0x")?;
        (!digits.is_empty() && digits.bytes().all(|c| c.is_ascii_hexdigit())).then_some(address)
    })
}

pub fn launch(app: &str) -> Value {
    let (desktop, class, label) = match app {
        "lilin" => ("lilin-desktop", "lilin-desktop", "Lilin"),
        "t3" => ("t3code", "com.t3tools.T3Code", "T3 Code"),
        _ => return json!({"ok":false,"err":"Unknown app"}),
    };
    let clients = sh(&["hyprctl", "-j", "clients"], Duration::from_secs(2));
    let windows = serde_json::from_str(&clients).unwrap_or(Value::Null);
    if let Some(addr) = window_address(&windows, class) {
        let focus = format!(r#"hl.dsp.focus({{ window = "address:{addr}" }})"#);
        if sh(&["hyprctl", "dispatch", &focus], Duration::from_secs(2)).trim() == "ok" {
            return json!({"ok":true,"note":format!("Focused {label}")});
        }
    }
    // Use the visible desktop entry (including its environment wrapper). Run it outside
    // the pad's cgroup so a deck update can't close the application.
    if home().join(format!(".local/share/applications/{desktop}.desktop")).is_file()
        && util::ok(&["systemd-run", "--user", "--collect", "--quiet", "-p", "ExitType=cgroup", "gtk-launch", desktop])
    {
        json!({"ok":true,"note":format!("Opening {label}")})
    } else {
        json!({"ok":false,"err":format!("Couldn't open {label} ({desktop}.desktop)")})
    }
}

fn mix_step(old: i64, target: i64) -> (&'static str, i64) {
    let delta = target - old.clamp(-100, 100);
    (if delta < 0 { "game" } else { "comms" }, delta.abs())
}

pub fn balance(arg: &Value) -> Value {
    let Some(target @ -100..=100) = arg.as_i64() else {
        return json!({"ok":false,"err":"Invalid balance"});
    };
    // ember mix takes a relative step. Serialize the read + adjustment across clients.
    static MIX: Mutex<()> = Mutex::new(());
    let _guard = MIX.lock().unwrap();
    let (direction, amount) = mix_step(read_trim("mix").parse().unwrap_or(0), target);
    let ember = home().join(".local/bin/ember");
    if util::ok(&[ember.to_str().unwrap_or("ember"), "mix", direction, &amount.to_string()]) {
        json!({"ok":true})
    } else {
        json!({"ok":false,"err":"Couldn't set Game / Voice balance"})
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn balance_uses_relative_steps() {
        assert_eq!(mix_step(80, -100), ("game", 180));
        assert_eq!(mix_step(-20, 0), ("comms", 20));
        assert_eq!(mix_step(0, 100), ("comms", 100));
        assert_eq!(balance(&json!(101))["ok"], false);
        assert_eq!(balance(&json!("0"))["ok"], false);
    }
    #[test]
    fn only_focus_matching_window_addresses() {
        let clients = json!([{"class":"other","address":"0x1"}, {"class":"app","address":"0x4\""},
                             {"initialClass":"app","address":"0x5aaB"}]);
        assert_eq!(window_address(&clients, "app"), Some("0x5aaB"));
        assert_eq!(window_address(&clients, "missing"), None);
        assert_eq!(launch("other")["ok"], false);
    }
}
