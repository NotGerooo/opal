use crate::config::app_data_dir;
use crate::downloader::{download_batch, download_single, fetch_text, DownloadItem, DownloadProgress};
use serde::Deserialize;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use zip::ZipArchive;

const MOJANG_JAVA_ALL_URL: &str =
    "https://piston-meta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json";

#[derive(Debug, Clone)]
pub struct JavaRequirement {
    pub component: String,
    pub major_version: u32,
}

impl Default for JavaRequirement {
    fn default() -> Self {
        Self { component: "jre-legacy".into(), major_version: 8 }
    }
}

#[derive(Debug, Deserialize)]
struct MojangJavaEntry { manifest: MojangJavaManifestRef }
#[derive(Debug, Deserialize)]
struct MojangJavaManifestRef { url: String }
#[derive(Debug, Deserialize)]
struct MojangFilesManifest { files: HashMap<String, MojangFileNode> }
#[derive(Debug, Deserialize)]
struct MojangFileNode {
    #[serde(rename = "type")]
    kind: String,
    #[serde(default)]
    executable: bool,
    #[serde(default)]
    downloads: Option<MojangFileDownloads>,
}
#[derive(Debug, Deserialize)]
struct MojangFileDownloads { raw: Option<MojangRawFile> }
#[derive(Debug, Deserialize)]
struct MojangRawFile {
    url: String,
    #[serde(default)]
    sha1: Option<String>,
    #[serde(default)]
    size: Option<u64>,
}
#[derive(Debug, Deserialize)]
struct AdoptiumRelease { #[serde(default)] binaries: Vec<AdoptiumBinary> }
#[derive(Debug, Deserialize)]
struct AdoptiumBinary { package: Option<AdoptiumPackage> }
#[derive(Debug, Deserialize)]
struct AdoptiumPackage {
    link: String,
    #[serde(default)]
    checksum: Option<String>,
    #[serde(default)]
    size: Option<u64>,
}

pub fn runtime_dir() -> Result<PathBuf, String> {
    let dir = app_data_dir()?.join("runtime");
    fs::create_dir_all(&dir).map_err(|e| format!("No se pudo crear carpeta runtime: {e}"))?;
    Ok(dir)
}

fn mojang_platform_key() -> &'static str {
    if cfg!(target_os = "windows") {
        match std::env::consts::ARCH { "x86" => "windows-x86", "aarch64" => "windows-arm64", _ => "windows-x64" }
    } else if cfg!(target_os = "macos") {
        if std::env::consts::ARCH == "aarch64" { "mac-os-arm64" } else { "mac-os" }
    } else if std::env::consts::ARCH == "x86" { "linux-i386" } else { "linux" }
}

fn resolve_java_bin(candidate: &Path) -> Option<PathBuf> {
    if candidate.is_file() {
        #[cfg(target_os = "windows")]
        if candidate.file_name().and_then(|n| n.to_str()).is_some_and(|n| n.eq_ignore_ascii_case("java.exe")) {
            let javaw = candidate.with_file_name("javaw.exe");
            if javaw.is_file() { return Some(javaw); }
        }
        return Some(candidate.to_path_buf());
    }
    if candidate.is_dir() {
        #[cfg(target_os = "windows")]
        let names = ["bin\\javaw.exe", "bin\\java.exe", "javaw.exe", "java.exe"];
        #[cfg(not(target_os = "windows"))]
        let names = ["bin/java", "java"];
        for rel in names {
            let p = candidate.join(rel);
            if p.is_file() { return Some(p); }
        }
    }
    None
}

pub fn probe_java_major(java_exe: &Path) -> Result<u32, String> {
    let mut cmd = Command::new(java_exe);
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    let out = cmd.arg("-version").output().map_err(|e| format!("No se pudo ejecutar Java: {e}"))?;
    let combined = format!("{}\n{}", String::from_utf8_lossy(&out.stderr), String::from_utf8_lossy(&out.stdout));
    let quoted = combined.split('"').nth(1).ok_or_else(|| "Versión de Java irreconocible.".to_string())?;
    let mut parts = quoted.split('.');
    let first = parts.next().unwrap_or("");
    let raw = if first == "1" { parts.next().unwrap_or("") } else { first };
    let digits: String = raw.chars().take_while(|c| c.is_ascii_digit()).collect();
    digits.parse::<u32>().map_err(|_| "No se pudo leer versión principal de Java.".into())
}

fn is_major_match(found: u32, required: u32) -> bool {
    if required == 16 { found == 16 || found == 17 } else { found == required }
}

fn find_java_in_tree(root: &Path, required_major: u32, max_depth: usize) -> Option<PathBuf> {
    if !root.is_dir() { return None; }
    if let Some(bin) = resolve_java_bin(root) {
        if probe_java_major(&bin).is_ok_and(|m| is_major_match(m, required_major)) {
            return Some(bin);
        }
    }
    if max_depth == 0 { return None; }
    let Ok(entries) = fs::read_dir(root) else { return None };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_dir() {
            if let Some(found) = find_java_in_tree(&p, required_major, max_depth - 1) { return Some(found); }
        }
    }
    None
}

fn find_opal_runtime(req: &JavaRequirement) -> Option<PathBuf> {
    let base = runtime_dir().ok()?;
    for dir in [
        base.join(&req.component).join(mojang_platform_key()),
        base.join(&req.component),
        base.join(format!("temurin-{}", req.major_version)),
    ] {
        if dir.join(".opal-ready").is_file() {
            if let Some(bin) = find_java_in_tree(&dir, req.major_version, 2) { return Some(bin); }
        }
    }
    find_java_in_tree(&base, req.major_version, 3)
}

fn find_system_java(req: &JavaRequirement) -> Option<PathBuf> {
    let mut dirs = Vec::new();
    if let Some(jh) = std::env::var_os("JAVA_HOME") { dirs.push(PathBuf::from(jh)); }
    if let Some(path_var) = std::env::var_os("PATH") {
        for entry in std::env::split_paths(&path_var) {
            if let Some(bin) = resolve_java_bin(&entry) {
                if probe_java_major(&bin).is_ok_and(|m| is_major_match(m, req.major_version)) { return Some(bin); }
            }
        }
    }
    #[cfg(target_os = "windows")]
    {
        for env_key in ["ProgramFiles", "ProgramFiles(x86)"] {
            if let Some(pf) = std::env::var_os(env_key) {
                let p = PathBuf::from(pf);
                for v in ["Java", "Eclipse Adoptium", "Microsoft", "Zulu", "BellSoft", "Amazon Corretto"] { dirs.push(p.join(v)); }
            }
        }
        if let Some(la) = std::env::var_os("LOCALAPPDATA") {
            let l = PathBuf::from(la);
            dirs.push(l.join("Programs").join("Eclipse Adoptium"));
            dirs.push(l.join("Packages").join("Microsoft.4297127D64EC6_8wekyb3d8bbwe").join("LocalCache").join("Local").join("runtime"));
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        dirs.push(PathBuf::from("/usr/lib/jvm"));
        dirs.push(PathBuf::from("/Library/Java/JavaVirtualMachines"));
    }
    for root in dirs {
        if let Some(bin) = find_java_in_tree(&root, req.major_version, 3) { return Some(bin); }
    }
    None
}

fn sanitize_rel(rel: &str) -> Option<PathBuf> {
    let clean = rel.replace('\\', "/");
    if clean.is_empty() || clean.starts_with('/') || clean.contains(':') { return None; }
    let mut out = PathBuf::new();
    for seg in clean.split('/') {
        match seg { "" | "." => {} ".." => return None, p => out.push(p) }
    }
    if out.as_os_str().is_empty() || !out.components().all(|c| matches!(c, Component::Normal(_))) { None } else { Some(out) }
}

fn default_component_for_major(major: u32) -> &'static str {
    match major {
        0..=8 => "jre-legacy",
        9..=16 => "java-runtime-alpha",
        17..=20 => "java-runtime-gamma",
        21..=24 => "java-runtime-delta",
        _ => "java-runtime-epsilon",
    }
}

fn download_mojang_java<F>(agent: &ureq::Agent, req: &JavaRequirement, cancel: &AtomicBool, on_progress: &F) -> Result<PathBuf, String>
where F: Fn(f64, u64, bool) + Sync {
    let all_raw = fetch_text(agent, MOJANG_JAVA_ALL_URL, cancel)?;
    let all_map: HashMap<String, HashMap<String, Vec<MojangJavaEntry>>> =
        serde_json::from_str(&all_raw).map_err(|e| format!("Manifiesto Java inválido: {e}"))?;
    let plat = mojang_platform_key();
    let plat_map = all_map.get(plat).ok_or_else(|| format!("Sin runtime Java Mojang para {plat}"))?;
    let comp_name = if plat_map.get(&req.component).is_some_and(|v| !v.is_empty()) { req.component.as_str() } else { default_component_for_major(req.major_version) };
    let entry = plat_map.get(comp_name).and_then(|v| v.first()).ok_or_else(|| format!("Runtime {comp_name} no disponible"))?;

    let manifest_raw = fetch_text(agent, &entry.manifest.url, cancel)?;
    let manifest: MojangFilesManifest = serde_json::from_str(&manifest_raw).map_err(|e| format!("Archivos Java inválidos: {e}"))?;
    let dest_root = runtime_dir()?.join(comp_name).join(plat);
    fs::create_dir_all(&dest_root).map_err(|e| format!("Error creando destino Java: {e}"))?;

    let (mut items, mut executables) = (Vec::new(), Vec::new());
    for (rel_str, node) in manifest.files {
        let Some(rel_path) = sanitize_rel(&rel_str) else { continue };
        let target = dest_root.join(rel_path);
        if node.kind == "directory" {
            let _ = fs::create_dir_all(&target);
        } else if node.kind == "file" {
            if let Some(raw) = node.downloads.and_then(|d| d.raw) {
                if node.executable { executables.push(target.clone()); }
                items.push(DownloadItem { url: raw.url, dest: target, sha1: raw.sha1, sha256: None, size: raw.size });
            }
        }
    }

    download_batch(agent, items, 8, cancel, |p: DownloadProgress| {
        let pct = if p.bytes_total > 0 { (p.bytes_done as f64 / p.bytes_total as f64) * 100.0 } else { 0.0 };
        on_progress(pct, p.speed_bps, false);
    })?;

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        for exe in executables {
            if let Ok(meta) = fs::metadata(&exe) {
                let mut perms = meta.permissions();
                perms.set_mode(0o755);
                let _ = fs::set_permissions(&exe, perms);
            }
        }
    }
    let _ = executables;

    let bin = find_java_in_tree(&dest_root, req.major_version, 2).ok_or_else(|| "Falta ejecutable tras descargar Java.".to_string())?;
    let _ = fs::write(dest_root.join(".opal-ready"), b"ok");
    Ok(bin)
}

fn download_adoptium_java<F>(agent: &ureq::Agent, req: &JavaRequirement, cancel: &AtomicBool, on_progress: &F) -> Result<PathBuf, String>
where F: Fn(f64, u64, bool) + Sync {
    let os = if cfg!(target_os = "windows") { "windows" } else if cfg!(target_os = "macos") { "mac" } else { "linux" };
    let arch = match std::env::consts::ARCH { "x86" => "x86", "aarch64" => "aarch64", _ => "x64" };
    let mut chosen: Option<AdoptiumPackage> = None;
    for image_type in ["jre", "jdk"] {
        let url = format!(
            "https://api.adoptium.net/v3/assets/feature_releases/{}/ga?architecture={arch}&heap_size=normal&image_type={image_type}&jvm_impl=hotspot&os={os}&page=0&page_size=1&project=jdk",
            req.major_version
        );
        if let Ok(raw) = fetch_text(agent, &url, cancel) {
            if let Ok(list) = serde_json::from_str::<Vec<AdoptiumRelease>>(&raw) {
                if let Some(pkg) = list.into_iter().flat_map(|r| r.binaries).find_map(|b| b.package) {
                    if pkg.link.ends_with(".zip") { chosen = Some(pkg); break; }
                }
            }
        }
    }

    let pkg = chosen.ok_or_else(|| format!("No se encontró Java {} compatible.", req.major_version))?;
    let base = runtime_dir()?;
    let zip_path = base.join(format!("temurin-{}.zip", req.major_version));
    let total = pkg.size.unwrap_or(40 * 1024 * 1024);
    let downloaded = AtomicU64::new(0);

    download_single(agent, &DownloadItem { url: pkg.link, dest: zip_path.clone(), sha1: None, sha256: pkg.checksum, size: pkg.size }, cancel, &|n, _| {
        let done = downloaded.fetch_add(n, Ordering::Relaxed) + n;
        on_progress(((done as f64 / total.max(1) as f64) * 85.0).min(85.0), 0, false);
    })?;

    on_progress(88.0, 0, true);
    let tmp_dir = base.join(format!("temurin-{}.tmp", req.major_version));
    let final_dir = base.join(format!("temurin-{}", req.major_version));
    if tmp_dir.exists() { let _ = fs::remove_dir_all(&tmp_dir); }
    fs::create_dir_all(&tmp_dir).map_err(|e| format!("Error preparando extracción Java: {e}"))?;

    let file = fs::File::open(&zip_path).map_err(|e| format!("Error abriendo archivo Java: {e}"))?;
    let mut archive = ZipArchive::new(file).map_err(|e| format!("Archivo Java ZIP inválido: {e}"))?;
    let mut top_roots = HashSet::new();
    for i in 0..archive.len() {
        if let Ok(e) = archive.by_index(i) {
            if let Some(rel) = e.enclosed_name() {
                if let Some(Component::Normal(first)) = rel.components().next() {
                    top_roots.insert(first.to_os_string());
                }
            }
        }
    }
    let strip_root = top_roots.len() == 1;

    for i in 0..archive.len() {
        if cancel.load(Ordering::Relaxed) { let _ = fs::remove_dir_all(&tmp_dir); return Err("ERR_CANCELLED".into()); }
        let mut entry = archive.by_index(i).map_err(|e| format!("Error extrayendo Java: {e}"))?;
        let Some(rel) = entry.enclosed_name() else { continue };
        let rel_stripped: PathBuf = if strip_root { rel.components().skip(1).collect() } else { rel };
        if rel_stripped.as_os_str().is_empty() || !rel_stripped.components().all(|c| matches!(c, Component::Normal(_))) { continue; }
        let target = tmp_dir.join(rel_stripped);
        if entry.is_dir() {
            fs::create_dir_all(&target).map_err(|e| format!("Error creando carpeta Java: {e}"))?;
        } else {
            if let Some(p) = target.parent() { fs::create_dir_all(p).map_err(|e| format!("Error creando carpeta Java: {e}"))?; }
            let mut out = fs::File::create(&target).map_err(|e| format!("Error escribiendo Java: {e}"))?;
            std::io::copy(&mut entry, &mut out).map_err(|e| format!("Error copiando Java: {e}"))?;
        }
    }
    drop(archive);
    let _ = fs::remove_file(&zip_path);
    if final_dir.exists() { let _ = fs::remove_dir_all(&final_dir); }
    fs::rename(&tmp_dir, &final_dir).map_err(|e| format!("Error instalando Java: {e}"))?;
    let _ = fs::write(final_dir.join(".opal-ready"), b"ok");
    on_progress(100.0, 0, true);

    find_java_in_tree(&final_dir, req.major_version, 2).ok_or_else(|| "Falta ejecutable en Temurin.".to_string())
}

pub fn ensure_java<F>(
    agent: &ureq::Agent,
    req: &JavaRequirement,
    java_mode: &str,
    manual_path: Option<&str>,
    cancel: &AtomicBool,
    on_progress: F,
) -> Result<PathBuf, String>
where F: Fn(f64, u64, bool) + Sync {
    if java_mode == "manual" {
        let raw = manual_path.map(str::trim).filter(|s| !s.is_empty()).ok_or_else(|| "ERR_JAVA_MANUAL".to_string())?;
        let bin = resolve_java_bin(Path::new(raw)).ok_or_else(|| "ERR_JAVA_MANUAL".to_string())?;
        probe_java_major(&bin).map_err(|_| "ERR_JAVA_MANUAL".to_string())?;
        return Ok(bin);
    }
    if let Some(bin) = find_opal_runtime(req) { return Ok(bin); }
    if let Some(bin) = find_system_java(req) { return Ok(bin); }

    match download_mojang_java(agent, req, cancel, &on_progress) {
        Ok(bin) => Ok(bin),
        Err(err) if err == "ERR_CANCELLED" || err == "ERR_DISK_FULL" => Err(err),
        Err(_) => download_adoptium_java(agent, req, cancel, &on_progress),
    }
}