use crate::downloader::{fetch_text, verify_file, DownloadItem};
use crate::versions::{read_cached_manifest, refresh_manifest};
use serde::Deserialize;
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::{atomic::AtomicBool, OnceLock};
use zip::ZipArchive;

#[derive(Debug, Clone, Deserialize)]
pub struct VersionJson {
    pub id: String,
    #[serde(rename = "type", default)]
    pub kind: String,
    #[serde(rename = "mainClass", default)]
    pub main_class: String,
    #[serde(rename = "minecraftArguments", default)]
    pub minecraft_arguments: Option<String>,
    #[serde(default)]
    pub arguments: Option<ArgumentsBlock>,
    #[serde(rename = "assetIndex", default)]
    pub asset_index: Option<AssetIndexInfo>,
    #[serde(default)]
    pub downloads: Option<VersionDownloads>,
    #[serde(default)]
    pub libraries: Vec<LibraryEntry>,
    #[serde(rename = "javaVersion", default)]
    pub java_version: Option<JavaVersionInfo>,
    #[serde(default)]
    pub logging: Option<LoggingSection>,
}

#[derive(Debug, Clone, Deserialize, Default)]
pub struct ArgumentsBlock {
    #[serde(default)]
    pub game: Vec<Value>,
    #[serde(default)]
    pub jvm: Vec<Value>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AssetIndexInfo {
    pub id: String,
    #[serde(default)]
    pub sha1: Option<String>,
    #[serde(default)]
    pub size: Option<u64>,
    pub url: String,
}

#[derive(Debug, Clone, Deserialize, Default)]
pub struct VersionDownloads {
    #[serde(default)]
    pub client: Option<DownloadFileRef>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct DownloadFileRef {
    #[serde(default)]
    pub path: Option<String>,
    #[serde(default)]
    pub sha1: Option<String>,
    #[serde(default)]
    pub size: Option<u64>,
    pub url: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct LibraryEntry {
    pub name: String,
    #[serde(default)]
    pub downloads: Option<LibraryDownloads>,
    #[serde(default)]
    pub natives: Option<HashMap<String, String>>,
    #[serde(default)]
    pub extract: Option<ExtractConfig>,
    #[serde(default)]
    pub rules: Option<Vec<Rule>>,
    #[serde(default)]
    pub url: Option<String>,
}

#[derive(Debug, Clone, Deserialize, Default)]
pub struct LibraryDownloads {
    #[serde(default)]
    pub artifact: Option<DownloadFileRef>,
    #[serde(default)]
    pub classifiers: Option<HashMap<String, DownloadFileRef>>,
}

#[derive(Debug, Clone, Deserialize, Default)]
pub struct ExtractConfig {
    #[serde(default)]
    pub exclude: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Rule {
    pub action: String,
    #[serde(default)]
    pub os: Option<OsRule>,
    #[serde(default)]
    pub features: Option<HashMap<String, bool>>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct OsRule {
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub arch: Option<String>,
    #[serde(default)]
    pub version: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct JavaVersionInfo {
    pub component: String,
    #[serde(rename = "majorVersion")]
    pub major_version: u32,
}

#[derive(Debug, Clone, Deserialize)]
pub struct LoggingSection {
    #[serde(default)]
    pub client: Option<LoggingClient>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct LoggingClient {
    #[serde(default)]
    pub argument: Option<String>,
    pub file: LoggingFile,
}

#[derive(Debug, Clone, Deserialize)]
pub struct LoggingFile {
    pub id: String,
    #[serde(default)]
    pub sha1: Option<String>,
    #[serde(default)]
    pub size: Option<u64>,
    pub url: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AssetIndexFile {
    #[serde(default)]
    pub objects: HashMap<String, AssetObject>,
    #[serde(rename = "virtual", default)]
    pub is_virtual: bool,
    #[serde(default)]
    pub map_to_resources: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AssetObject {
    pub hash: String,
    pub size: u64,
}

pub struct CollectedLibraries {
    pub downloads: Vec<DownloadItem>,
    pub classpath: Vec<PathBuf>,
    pub native_jars: Vec<(PathBuf, Vec<String>)>,
}

pub fn current_os_name() -> &'static str {
    if cfg!(target_os = "windows") { "windows" }
    else if cfg!(target_os = "macos") { "osx" }
    else { "linux" }
}

pub fn current_arch_mojang() -> &'static str {
    match std::env::consts::ARCH {
        "x86_64" => "x86_64",
        "x86" => "x86",
        "aarch64" => "arm64",
        other => other,
    }
}

pub fn current_bits() -> &'static str {
    if cfg!(target_pointer_width = "64") { "64" } else { "32" }
}

fn windows_version_cached() -> &'static str {
    static VER: OnceLock<String> = OnceLock::new();
    VER.get_or_init(|| {
        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            let mut cmd = std::process::Command::new("cmd");
            cmd.creation_flags(0x0800_0000);
            if let Ok(out) = cmd.args(["/C", "ver"]).output() {
                let text = String::from_utf8_lossy(&out.stdout);
                for tok in text.split(|c: char| !c.is_ascii_digit() && c != '.') {
                    if tok.contains('.') && tok.chars().next().is_some_and(|c| c.is_ascii_digit()) {
                        return tok.to_string();
                    }
                }
            }
            "10.0".to_string()
        }
        #[cfg(not(target_os = "windows"))]
        { String::new() }
    })
}

fn os_version_matches(pattern: &str) -> bool {
    let ver = windows_version_cached();
    if ver.is_empty() { return false; }
    let clean = pattern.trim_start_matches('^').replace("\\.", ".");
    ver.starts_with(&clean)
}

pub fn rules_allow(rules: Option<&[Rule]>, features: &HashMap<String, bool>) -> bool {
    let Some(list) = rules else { return true };
    if list.is_empty() { return true; }
    let os_name = current_os_name();
    let arch = current_arch_mojang();
    let mut allowed = false;

    for rule in list {
        let mut matched = true;
        if let Some(os) = &rule.os {
            if let Some(name) = &os.name {
                if name != os_name { matched = false; }
            }
            if matched {
                if let Some(rule_arch) = &os.arch {
                    let norm = if rule_arch == "amd64" { "x86_64" } else { rule_arch.as_str() };
                    if norm != arch { matched = false; }
                }
            }
            if matched {
                if let Some(ver_pat) = &os.version {
                    if !os_version_matches(ver_pat) { matched = false; }
                }
            }
        }
        if matched {
            if let Some(req_features) = &rule.features {
                for (k, expected) in req_features {
                    if features.get(k).copied().unwrap_or(false) != *expected {
                        matched = false;
                        break;
                    }
                }
            }
        }
        if matched { allowed = rule.action == "allow"; }
    }
    allowed
}

pub fn maven_to_rel_path(coord: &str) -> Option<String> {
    let (main, ext) = match coord.split_once('@') { Some((l, r)) => (l, r), None => (coord, "jar") };
    let parts: Vec<&str> = main.split(':').collect();
    if parts.len() < 3 { return None; }
    let (group, artifact, version) = (parts[0].replace('.', "/"), parts[1], parts[2]);
    if parts.len() >= 4 && !parts[3].is_empty() {
        Some(format!("{group}/{artifact}/{version}/{artifact}-{version}-{}.{ext}", parts[3]))
    } else {
        Some(format!("{group}/{artifact}/{version}/{artifact}-{version}.{ext}"))
    }
}

fn lib_key(coord: &str) -> String {
    let mut parts = coord.split(':');
    let g = parts.next().unwrap_or("");
    let a = parts.next().unwrap_or("");
    let _v = parts.next().unwrap_or("");
    let c = parts.next().unwrap_or("");
    format!("{g}:{a}:{c}")
}

fn atomic_write_text(dest: &Path, text: &str) -> Result<(), String> {
    if let Some(p) = dest.parent() {
        fs::create_dir_all(p).map_err(|e| format!("Error creando carpeta de versión: {e}"))?;
    }
    let mut tmp_os = dest.as_os_str().to_os_string();
    tmp_os.push(".tmp");
    let tmp = PathBuf::from(tmp_os);
    let mut f = fs::File::create(&tmp).map_err(|e| format!("Error creando temporal JSON: {e}"))?;
    f.write_all(text.as_bytes()).map_err(|e| format!("Error escribiendo JSON: {e}"))?;
    f.flush().map_err(|e| format!("Error finalizando JSON: {e}"))?;
    drop(f);
    if dest.exists() { let _ = fs::remove_file(dest); }
    fs::rename(&tmp, dest).map_err(|e| format!("Error guardando JSON: {e}"))?;
    Ok(())
}

pub fn load_or_fetch_version_json(
    agent: &ureq::Agent,
    game_dir: &Path,
    version_id: &str,
    cancel: &AtomicBool,
) -> Result<VersionJson, String> {
    let json_path = game_dir.join("versions").join(version_id).join(format!("{version_id}.json"));
    if json_path.is_file() {
        if let Ok(raw) = fs::read_to_string(&json_path) {
            if let Ok(parsed) = serde_json::from_str::<VersionJson>(&raw) {
                return Ok(parsed);
            }
        }
    }

    let url = read_cached_manifest()?
        .and_then(|c| c.versions.into_iter().find(|v| v.id == version_id).map(|v| v.url));

    let target_url = match url {
        Some(u) => u,
        None => refresh_manifest()
            .map_err(|_| "ERR_OFFLINE".to_string())?
            .versions
            .into_iter()
            .find(|v| v.id == version_id)
            .map(|v| v.url)
            .ok_or_else(|| format!("Versión no encontrada en Mojang: {version_id}"))?,
    };

    let raw = fetch_text(agent, &target_url, cancel)?;
    let parsed: VersionJson = serde_json::from_str(&raw).map_err(|e| format!("JSON de versión inválido: {e}"))?;
    atomic_write_text(&json_path, &raw)?;
    Ok(parsed)
}

pub fn collect_libraries(game_dir: &Path, version: &VersionJson) -> CollectedLibraries {
    let libs_dir = game_dir.join("libraries");
    let os_name = current_os_name();
    let empty_features = HashMap::new();
    let (mut downloads, mut classpath, mut seen_cp_keys, mut native_jars) = (Vec::new(), Vec::new(), HashSet::new(), Vec::new());

    for lib in &version.libraries {
        if !rules_allow(lib.rules.as_deref(), &empty_features) { continue; }
        let excludes = lib.extract.as_ref().map(|e| e.exclude.clone()).unwrap_or_default();

        if let Some(dl) = &lib.downloads {
            if let Some(art) = &dl.artifact {
                if let Some(rel_path) = art.path.clone().or_else(|| maven_to_rel_path(&lib.name)) {
                    let full = libs_dir.join(rel_path.replace('/', std::path::MAIN_SEPARATOR_STR));
                    downloads.push(DownloadItem { url: art.url.clone(), dest: full.clone(), sha1: art.sha1.clone(), sha256: None, size: art.size });
                    if seen_cp_keys.insert(lib_key(&lib.name)) { classpath.push(full.clone()); }
                    if lib.name.contains(":natives-") { native_jars.push((full, excludes.clone())); }
                }
            }
            if let Some(natives_map) = &lib.natives {
                if let Some(classifier_tpl) = natives_map.get(os_name) {
                    let classifier = classifier_tpl.replace("${arch}", current_bits());
                    if let Some(nat) = dl.classifiers.as_ref().and_then(|c| c.get(&classifier)) {
                        if let Some(rel_path) = nat.path.clone().or_else(|| maven_to_rel_path(&format!("{}:{classifier}", lib.name))) {
                            let full = libs_dir.join(rel_path.replace('/', std::path::MAIN_SEPARATOR_STR));
                            downloads.push(DownloadItem { url: nat.url.clone(), dest: full.clone(), sha1: nat.sha1.clone(), sha256: None, size: nat.size });
                            native_jars.push((full, excludes));
                        }
                    }
                }
            }
        } else if let Some(base_url) = &lib.url {
            if let Some(rel_path) = maven_to_rel_path(&lib.name) {
                let full = libs_dir.join(rel_path.replace('/', std::path::MAIN_SEPARATOR_STR));
                downloads.push(DownloadItem { url: format!("{}/{rel_path}", base_url.trim_end_matches('/')), dest: full.clone(), sha1: None, sha256: None, size: None });
                if seen_cp_keys.insert(lib_key(&lib.name)) { classpath.push(full); }
            }
        }
    }

    CollectedLibraries { downloads, classpath, native_jars }
}

pub fn extract_natives(native_jars: &[(PathBuf, Vec<String>)], natives_dir: &Path) -> Result<(), String> {
    fs::create_dir_all(natives_dir).map_err(|e| format!("Error creando carpeta natives: {e}"))?;
    for (jar_path, excludes) in native_jars {
        if !jar_path.is_file() { continue; }
        let file = fs::File::open(jar_path).map_err(|e| format!("Error abriendo jar nativo: {e}"))?;
        let mut archive = ZipArchive::new(file).map_err(|e| format!("Jar nativo dañado: {e}"))?;
        for idx in 0..archive.len() {
            let mut entry = archive.by_index(idx).map_err(|e| format!("Error leyendo entrada nativa: {e}"))?;
            if entry.is_dir() { continue; }
            let raw_name = entry.name().replace('\\', "/");
            if excludes.iter().any(|ex| raw_name.starts_with(ex.as_str()))
                || raw_name.starts_with("META-INF/")
                || raw_name.ends_with(".sha1")
                || raw_name.ends_with(".git")
            {
                continue;
            }
            let Some(rel) = entry.enclosed_name() else { continue };
            if !rel.components().all(|c| matches!(c, Component::Normal(_))) { continue; }
            let out_path = natives_dir.join(&rel);
            if let Some(p) = out_path.parent() {
                fs::create_dir_all(p).map_err(|e| format!("Error creando subcarpeta nativa: {e}"))?;
            }
            let mut out = fs::File::create(&out_path).map_err(|e| format!("Error creando archivo nativo: {e}"))?;
            std::io::copy(&mut entry, &mut out).map_err(|e| format!("Error extrayendo nativo: {e}"))?;
        }
    }
    Ok(())
}

pub fn load_or_fetch_asset_index(
    agent: &ureq::Agent,
    game_dir: &Path,
    info: &AssetIndexInfo,
    cancel: &AtomicBool,
) -> Result<AssetIndexFile, String> {
    let idx_path = game_dir.join("assets").join("indexes").join(format!("{}.json", info.id));
    if verify_file(&idx_path, info.size, info.sha1.as_deref(), None) || (idx_path.is_file() && info.sha1.is_none()) {
        if let Ok(raw) = fs::read_to_string(&idx_path) {
            if let Ok(parsed) = serde_json::from_str::<AssetIndexFile>(&raw) {
                return Ok(parsed);
            }
        }
    }

    let raw = fetch_text(agent, &info.url, cancel)?;
    let parsed: AssetIndexFile = serde_json::from_str(&raw).map_err(|e| format!("Índice de assets inválido: {e}"))?;
    atomic_write_text(&idx_path, &raw)?;
    Ok(parsed)
}

pub fn prepare_asset_items(game_dir: &Path, index: &AssetIndexFile) -> Vec<DownloadItem> {
    let objects_dir = game_dir.join("assets").join("objects");
    let mut seen_hashes = HashSet::with_capacity(index.objects.len());
    let mut items = Vec::with_capacity(index.objects.len());
    for obj in index.objects.values() {
        if obj.hash.len() < 2 || !seen_hashes.insert(obj.hash.clone()) { continue; }
        let prefix = &obj.hash[..2];
        items.push(DownloadItem {
            url: format!("https://resources.download.minecraft.net/{prefix}/{}", obj.hash),
            dest: objects_dir.join(prefix).join(&obj.hash),
            sha1: Some(obj.hash.clone()),
            sha256: None,
            size: Some(obj.size),
        });
    }
    items
}

pub fn sync_virtual_assets(game_dir: &Path, index: &AssetIndexFile) -> Result<(), String> {
    if !index.is_virtual && !index.map_to_resources { return Ok(()); }
    let objects_dir = game_dir.join("assets").join("objects");
    let target_root = if index.map_to_resources {
        game_dir.join("resources")
    } else {
        game_dir.join("assets").join("virtual").join("legacy")
    };
    for (rel_key, obj) in &index.objects {
        if obj.hash.len() < 2 { continue; }
        let src = objects_dir.join(&obj.hash[..2]).join(&obj.hash);
        if !src.is_file() { continue; }
        let dst = target_root.join(rel_key.replace('/', std::path::MAIN_SEPARATOR_STR));
        if dst.is_file() { continue; }
        if let Some(p) = dst.parent() {
            fs::create_dir_all(p).map_err(|e| format!("Error creando carpeta virtual assets: {e}"))?;
        }
        fs::copy(&src, &dst).map_err(|e| format!("Error copiando virtual asset: {e}"))?;
    }
    Ok(())
}