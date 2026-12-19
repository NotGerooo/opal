use sha1::{Digest as _, Sha1};
use sha2::Sha256;
use std::fs::File;
use std::io::{BufReader, Read};
use std::path::Path;

const BUF_LEN: usize = 64 * 1024;

fn bytes_to_hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(&mut out, "{b:02x}");
    }
    out
}

pub fn sha1_file(path: &Path) -> Result<String, String> {
    let file = File::open(path).map_err(|e| format!("No se pudo abrir archivo para SHA-1: {e}"))?;
    let mut reader = BufReader::with_capacity(BUF_LEN, file);
    let mut hasher = Sha1::new();
    let mut buf = [0u8; BUF_LEN];
    loop {
        let n = reader.read(&mut buf).map_err(|e| format!("Error leyendo archivo: {e}"))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(bytes_to_hex(hasher.finalize().as_slice()))
}

pub fn sha256_file(path: &Path) -> Result<String, String> {
    let file = File::open(path).map_err(|e| format!("No se pudo abrir archivo para SHA-256: {e}"))?;
    let mut reader = BufReader::with_capacity(BUF_LEN, file);
    let mut hasher = Sha256::new();
    let mut buf = [0u8; BUF_LEN];
    loop {
        let n = reader.read(&mut buf).map_err(|e| format!("Error leyendo archivo: {e}"))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(bytes_to_hex(hasher.finalize().as_slice()))
}

pub fn is_disk_full(err: &std::io::Error) -> bool {
    if matches!(err.raw_os_error(), Some(112) | Some(39) | Some(28)) {
        return true;
    }
    let msg = err.to_string().to_ascii_lowercase();
    msg.contains("not enough space") || msg.contains("no space left") || msg.contains("espacio insuficiente")
}