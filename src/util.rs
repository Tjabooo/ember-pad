//! Small process and path helpers.

use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::time::Duration;

pub fn home() -> PathBuf {
    std::env::var_os("HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("/"))
}

/// Run a command and return its stdout ("" on any failure or after `timeout`).
pub fn sh(args: &[&str], timeout: Duration) -> String {
    let Some((cmd, rest)) = args.split_first() else { return String::new() };
    // Drain stdout while the process runs. Large PipeWire/Hyprland inventories
    // can fill a pipe and deadlock a wait-before-read loop.
    Command::new("timeout")
        .arg("--kill-after=1s")
        .arg(format!("{}s", timeout.as_secs_f64()))
        .arg(cmd)
        .args(rest)
        .stdin(Stdio::null())
        .stderr(Stdio::null())
        .output()
        .ok()
        .filter(|out| out.status.success())
        .map(|out| String::from_utf8_lossy(&out.stdout).into_owned())
        .unwrap_or_default()
}

/// Exit status of a command, quietly (false if it couldn't run).
pub fn ok(args: &[&str]) -> bool {
    let Some((cmd, rest)) = args.split_first() else { return false };
    Command::new(cmd)
        .args(rest)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
        .is_ok_and(|s| s.success())
}
