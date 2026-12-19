use crate::hash::{is_disk_full, sha1_file, sha256_file};
use std::collections::{HashSet, VecDeque};
use std::fs::{self, OpenOptions};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

const USER_AGENT: &str = concat!("Opal/", env!("CARGO_PKG_VERSION"));
const CHUNK_SIZE: usize = 32 * 1024;
const MAX_ATTEMPTS: usize = 3;

#[derive(Debug, Clone)]
pub struct DownloadItem {
    pub url: String,
    pub dest: PathBuf,
    pub sha1: Option<String>,
    pub sha256: Option<String>,
    pub size: Option<u64>,
}

#[derive(Debug, Clone)]
pub struct DownloadProgress {
    pub files_done: usize,
    pub files_total: usize,
    pub bytes_done: u64,
    pub bytes_total: u64,
    pub speed_bps: u64,
}

pub fn make_agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(15))
        .timeout_read(Duration::from_secs(45))
        .build()
}

pub fn sleep_cancellable(ms: u64, cancel: &AtomicBool) -> bool {
    let mut left = ms;
    while left > 0 {
        if cancel.load(Ordering::Relaxed) {
            return false;
        }
        let step = left.min(50);
        std::thread::sleep(Duration::from_millis(step));
        left -= step;
    }
    !cancel.load(Ordering::Relaxed)
}

fn map_ureq_error(err: ureq::Error) -> String {
    match err {
        ureq::Error::Status(code, _) => format!("ERR_HTTP::{code}"),
        ureq::Error::Transport(t) => {
            let kind = format!("{:?}", t.kind());
            if matches!(kind.as_str(), "Dns" | "ConnectionFailed" | "Io") {
                "ERR_OFFLINE".into()
            } else {
                format!("ERR_OFFLINE::{t}")
            }
        }
    }
}

pub fn fetch_text(agent: &ureq::Agent, url: &str, cancel: &AtomicBool) -> Result<String, String> {
    let mut last_err = String::from("ERR_OFFLINE");
    for attempt in 0..MAX_ATTEMPTS {
        if cancel.load(Ordering::Relaxed) {
            return Err("ERR_CANCELLED".into());
        }
        match agent.get(url).set("User-Agent", USER_AGENT).call() {
            Ok(resp) => return resp.into_string().map_err(|e| format!("ERR_OFFLINE::{e}")),
            Err(e) => {
                last_err = map_ureq_error(e);
                if attempt + 1 < MAX_ATTEMPTS && !sleep_cancellable(350 * (attempt as u64 + 1), cancel) {
                    return Err("ERR_CANCELLED".into());
                }
            }
        }
    }
    Err(last_err)
}

pub fn verify_file(path: &Path, expected_size: Option<u64>, sha1: Option<&str>, sha256: Option<&str>) -> bool {
    let Ok(meta) = fs::metadata(path) else { return false };
    if !meta.is_file() {
        return false;
    }
    if let Some(size) = expected_size {
        if meta.len() != size {
            return false;
        }
    } else if meta.len() == 0 {
        return false;
    }
    if let Some(expected) = sha1.filter(|s| !s.is_empty()) {
        let Ok(actual) = sha1_file(path) else { return false };
        if !actual.eq_ignore_ascii_case(expected) {
            return false;
        }
    }
    if let Some(expected) = sha256.filter(|s| !s.is_empty()) {
        let Ok(actual) = sha256_file(path) else { return false };
        if !actual.eq_ignore_ascii_case(expected) {
            return false;
        }
    }
    true
}

fn part_path(dest: &Path) -> PathBuf {
    let mut os = dest.as_os_str().to_os_string();
    os.push(".part");
    PathBuf::from(os)
}

fn ensure_parent(path: &Path) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| {
            if is_disk_full(&e) { "ERR_DISK_FULL".into() } else { format!("Error creando carpeta: {e}") }
        })?;
    }
    Ok(())
}

pub fn download_single(
    agent: &ureq::Agent,
    item: &DownloadItem,
    cancel: &AtomicBool,
    on_bytes: &dyn Fn(u64, bool),
) -> Result<(), String> {
    if cancel.load(Ordering::Relaxed) {
        return Err("ERR_CANCELLED".into());
    }
    if verify_file(&item.dest, item.size, item.sha1.as_deref(), item.sha256.as_deref()) {
        return Ok(());
    }
    ensure_parent(&item.dest)?;
    let part = part_path(&item.dest);
    let mut last_err = String::from("ERR_OFFLINE");
    let mut reported_resumed = false;

    for attempt in 0..MAX_ATTEMPTS {
        if cancel.load(Ordering::Relaxed) {
            return Err("ERR_CANCELLED".into());
        }
        let existing_len = fs::metadata(&part).map(|m| m.len()).unwrap_or(0);
        let resume_from = match item.size {
            Some(total) if existing_len > 0 && existing_len < total => existing_len,
            None if existing_len > 0 => existing_len,
            _ => {
                let _ = fs::remove_file(&part);
                0
            }
        };

        let mut req = agent.get(&item.url).set("User-Agent", USER_AGENT);
        if resume_from > 0 {
            req = req.set("Range", &format!("bytes={resume_from}-"));
        }

        let resp = match req.call() {
            Ok(r) => r,
            Err(ureq::Error::Status(416, _)) => {
                let _ = fs::remove_file(&part);
                last_err = "ERR_HTTP::416".into();
                continue;
            }
            Err(e) => {
                last_err = map_ureq_error(e);
                if attempt + 1 < MAX_ATTEMPTS && !sleep_cancellable(400 * (attempt as u64 + 1), cancel) {
                    return Err("ERR_CANCELLED".into());
                }
                continue;
            }
        };

        let status = resp.status();
        let mut file = if status == 206 && resume_from > 0 {
            if !reported_resumed {
                on_bytes(resume_from, false);
                reported_resumed = true;
            }
            OpenOptions::new().create(true).append(true).open(&part)
        } else {
            OpenOptions::new().create(true).write(true).truncate(true).open(&part)
        }
        .map_err(|e| if is_disk_full(&e) { "ERR_DISK_FULL".into() } else { format!("Error abriendo temporal: {e}") })?;

        let mut reader = resp.into_reader();
        let mut buf = [0u8; CHUNK_SIZE];
        let mut transfer_err: Option<String> = None;

        loop {
            if cancel.load(Ordering::Relaxed) {
                return Err("ERR_CANCELLED".into());
            }
            match reader.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => {
                    if let Err(e) = file.write_all(&buf[..n]) {
                        let msg = if is_disk_full(&e) { "ERR_DISK_FULL".into() } else { format!("Error escribiendo archivo: {e}") };
                        if msg == "ERR_DISK_FULL" {
                            return Err(msg);
                        }
                        transfer_err = Some(msg);
                        break;
                    }
                    on_bytes(n as u64, true);
                }
                Err(e) => {
                    transfer_err = Some(format!("ERR_OFFLINE::{e}"));
                    break;
                }
            }
        }

        if let Some(err) = transfer_err {
            last_err = err;
            if attempt + 1 < MAX_ATTEMPTS && !sleep_cancellable(450 * (attempt as u64 + 1), cancel) {
                return Err("ERR_CANCELLED".into());
            }
            continue;
        }
        if let Err(e) = file.flush() {
            return Err(if is_disk_full(&e) { "ERR_DISK_FULL".into() } else { format!("Error cerrando archivo: {e}") });
        }
        drop(file);

        if verify_file(&part, item.size, item.sha1.as_deref(), item.sha256.as_deref()) {
            if item.dest.exists() {
                let _ = fs::remove_file(&item.dest);
            }
            fs::rename(&part, &item.dest).map_err(|e| {
                if is_disk_full(&e) { "ERR_DISK_FULL".into() } else { format!("Error moviendo archivo final: {e}") }
            })?;
            return Ok(());
        }

        let _ = fs::remove_file(&part);
        last_err = "ERR_HASH".into();
        if attempt + 1 < MAX_ATTEMPTS && !sleep_cancellable(350 * (attempt as u64 + 1), cancel) {
            return Err("ERR_CANCELLED".into());
        }
    }
    Err(last_err)
}

pub fn download_batch<F>(
    agent: &ureq::Agent,
    items: Vec<DownloadItem>,
    concurrency: usize,
    cancel: &AtomicBool,
    on_progress: F,
) -> Result<(), String>
where
    F: Fn(DownloadProgress) + Sync,
{
    let mut seen = HashSet::new();
    let mut unique = Vec::with_capacity(items.len());
    for item in items {
        if seen.insert(item.dest.clone()) {
            unique.push(item);
        }
    }

    let files_total = unique.len();
    if files_total == 0 {
        on_progress(DownloadProgress { files_done: 0, files_total: 0, bytes_done: 0, bytes_total: 0, speed_bps: 0 });
        return Ok(());
    }

    let mut pending = VecDeque::new();
    let mut pre_done = 0usize;
    let mut pre_bytes = 0u64;
    let mut total_bytes = 0u64;

    for item in unique {
        let est = item.size.unwrap_or(64 * 1024);
        total_bytes += est;
        if verify_file(&item.dest, item.size, item.sha1.as_deref(), item.sha256.as_deref()) {
            pre_done += 1;
            pre_bytes += est;
        } else {
            pending.push_back(item);
        }
    }

    on_progress(DownloadProgress {
        files_done: pre_done,
        files_total,
        bytes_done: pre_bytes.min(total_bytes),
        bytes_total: total_bytes,
        speed_bps: 0,
    });

    if pending.is_empty() {
        return Ok(());
    }

    let workers = concurrency.clamp(1, 8).min(pending.len());
    let queue = Mutex::new(pending);
    let files_done = AtomicUsize::new(pre_done);
    let bytes_done = AtomicU64::new(pre_bytes);
    let net_bytes = AtomicU64::new(0);
    let aborted = AtomicBool::new(false);
    let first_err: Mutex<Option<String>> = Mutex::new(None);
    let last_emit = Mutex::new(Instant::now());
    let started = Instant::now();

    let emit_now = |force: bool| {
        if !force {
            if let Ok(mut guard) = last_emit.try_lock() {
                if guard.elapsed() < Duration::from_millis(75) {
                    return;
                }
                *guard = Instant::now();
            } else {
                return;
            }
        }
        let elapsed = started.elapsed().as_secs_f64().max(0.15);
        let speed_bps = (net_bytes.load(Ordering::Relaxed) as f64 / elapsed) as u64;
        on_progress(DownloadProgress {
            files_done: files_done.load(Ordering::Relaxed).min(files_total),
            files_total,
            bytes_done: bytes_done.load(Ordering::Relaxed).min(total_bytes),
            bytes_total: total_bytes,
            speed_bps,
        });
    };

    std::thread::scope(|s| {
        for _ in 0..workers {
            s.spawn(|| loop {
                if cancel.load(Ordering::Relaxed) || aborted.load(Ordering::Relaxed) {
                    break;
                }
                let next = match queue.lock() {
                    Ok(mut q) => q.pop_front(),
                    Err(_) => None,
                };
                let Some(item) = next else { break };

                let on_chunk = |n: u64, from_net: bool| {
                    bytes_done.fetch_add(n, Ordering::Relaxed);
                    if from_net {
                        net_bytes.fetch_add(n, Ordering::Relaxed);
                    }
                    emit_now(false);
                };

                match download_single(agent, &item, cancel, &on_chunk) {
                    Ok(()) => {
                        files_done.fetch_add(1, Ordering::Relaxed);
                        emit_now(false);
                    }
                    Err(err) => {
                        aborted.store(true, Ordering::Relaxed);
                        if let Ok(mut guard) = first_err.lock() {
                            if guard.is_none() {
                                *guard = Some(err);
                            }
                        }
                        break;
                    }
                }
            });
        }
    });

    if cancel.load(Ordering::Relaxed) {
        return Err("ERR_CANCELLED".into());
    }
    if let Ok(mut guard) = first_err.lock() {
        if let Some(err) = guard.take() {
            return Err(err);
        }
    }

    on_progress(DownloadProgress {
        files_done: files_total,
        files_total,
        bytes_done: total_bytes,
        bytes_total: total_bytes,
        speed_bps: 0,
    });
    Ok(())
}