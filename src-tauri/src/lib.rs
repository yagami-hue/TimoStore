use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use tauri_plugin_opener::OpenerExt;
use time::{format_description::well_known::Rfc3339, OffsetDateTime};

const SNAPSHOTS: [(u32, &[u8]); 2] = [
    (2, include_bytes!("../../catalog/2.json")),
    (1, include_bytes!("../../catalog/1.json")),
];

fn review() -> Value {
    serde_json::from_str(include_str!("../../catalog/review.json")).unwrap_or_default()
}

fn checked(revision: u32, raw: &[u8]) -> Option<Value> {
    let digest: String = Sha256::digest(raw).iter().map(|b| format!("{b:02x}")).collect();
    if review()["digests"][revision.to_string()] != digest {
        return None;
    }
    let data: Value = serde_json::from_slice(raw).ok()?;
    OffsetDateTime::parse(data["generated_at"].as_str()?, &Rfc3339).ok()?;
    if data["schema_version"] != 1 || data["revision"] != revision
        || data["projects"].as_array()?.is_empty()
    {
        return None;
    }
    Some(data)
}

fn select(snapshots: &[(u32, &[u8])]) -> Option<Value> {
    snapshots.iter().enumerate().find_map(|(index, (rev, raw))| {
        let data = checked(*rev, raw)?;
        let platform = match std::env::consts::OS {
            "windows" => Some("Windows"),
            "macos" => Some("macOS"),
            "android" => Some("Android"),
            _ => None,
        };
        let arch = match std::env::consts::ARCH {
            "x86_64" => Some("x64"),
            "aarch64" => Some("arm64"),
            _ => None,
        };
        Some(json!({
            "data": data, "fallback": index > 0,
            "runtime": { "platform": platform, "arch": arch }
        }))
    })
}

#[tauri::command]
fn catalog() -> Option<Value> {
    select(&SNAPSHOTS)
}

// The renderer can request an ID only. No URL, command or file path crosses IPC.
fn destination(snapshot: &Value, id: &str) -> Option<String> {
    let project = snapshot["data"]["projects"].as_array()?.iter().find(|p| p["id"] == id)?;
    let source = &project["source"];
    let repo = source["repo"].as_str()?;
    let tag = source["tag"].as_str()?;
    let url = format!("https://github.com/{repo}/releases/tag/{tag}");
    (review()["releases"][id] == url).then_some(url)
}

#[tauri::command]
fn open_release(app: tauri::AppHandle, id: String) -> Result<(), ()> {
    let url = destination(&catalog().ok_or(())?, &id).ok_or(())?;
    app.opener().open_url(url, None::<&str>).map_err(|_| ())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::Builder::new().open_js_links_on_click(false).build())
        .invoke_handler(tauri::generate_handler![catalog, open_release])
        .run(tauri::generate_context!())
        .expect("Timo Store failed to start")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_corruption_and_falls_back() {
        assert_eq!(catalog().unwrap()["data"]["revision"], 2);
        let old = select(&[(2, b"{"), SNAPSHOTS[1]]).unwrap();
        assert_eq!(old["fallback"], true);
        assert_eq!(old["data"]["revision"], 1);
        assert!(select(&[(2, SNAPSHOTS[1].1), (1, b"{}")]).is_none());
        assert!(destination(&old, "sharex").is_none());
    }

    #[test]
    fn only_reviewed_releases() {
        let mut snapshot = catalog().unwrap();
        for id in ["clock", "subtitle", "https://github.com", "../localsend"] {
            assert!(destination(&snapshot, id).is_none());
        }
        assert_eq!(destination(&snapshot, "localsend").unwrap(),
            "https://github.com/localsend/localsend/releases/tag/v1.17.0");
        snapshot["data"]["projects"][0]["source"]["tag"] = json!("v1.17.0/../../download");
        assert!(destination(&snapshot, "localsend").is_none());
    }
}
