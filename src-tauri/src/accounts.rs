use crate::config::app_data_dir;
use crate::md5::offline_uuid_v3;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const FILE_NAME: &str = "accounts.json";
const TMP_NAME: &str = "accounts.json.tmp";
const MAX_SKIN_BYTES: usize = 2 * 1024 * 1024;
const PNG_SIG: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: String,
    pub username: String,
    pub account_type: String,
    pub default_skin: String,
    pub has_custom_skin: bool,
    pub skin_path: Option<String>,
    pub created_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct AccountsStore {
    pub active_account_id: Option<String>,
    pub accounts: Vec<Account>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OfflineIdentity {
    pub uuid: String,
    pub default_skin: String,
}

fn ensure_data_dir() -> Result<PathBuf, String> {
    let dir = app_data_dir()?;
    fs::create_dir_all(&dir).map_err(|e| format!("No se pudo crear carpeta Opal: {e}"))?;
    Ok(dir)
}

fn ensure_skins_dir() -> Result<PathBuf, String> {
    let dir = ensure_data_dir()?.join("skins");
    fs::create_dir_all(&dir).map_err(|e| format!("No se pudo crear carpeta skins: {e}"))?;
    Ok(dir)
}

fn now_secs() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

pub fn validate_username(raw: &str) -> Result<String, String> {
    let t = raw.trim();
    if !(3..=16).contains(&t.len()) { return Err("El nombre debe tener entre 3 y 16 caracteres.".into()); }
    if !t.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_') {
        return Err("El nombre solo puede usar letras, números o guion bajo.".into());
    }
    Ok(t.to_string())
}

fn sanitize_id(id: &str) -> Result<String, String> {
    let clean = id.trim().to_ascii_lowercase();
    if clean.is_empty() || !clean.bytes().all(|b| b.is_ascii_hexdigit() || b == b'-') {
        return Err("Identificador de cuenta inválido.".into());
    }
    Ok(clean)
}

fn atomic_write(path: &Path, tmp: &Path, bytes: &[u8]) -> Result<(), String> {
    let mut f = fs::File::create(tmp).map_err(|e| format!("Error creando temporal: {e}"))?;
    f.write_all(bytes).map_err(|e| format!("Error escribiendo archivo: {e}"))?;
    f.flush().map_err(|e| format!("Error finalizando archivo: {e}"))?;
    let _ = f.sync_all();
    drop(f);
    fs::rename(tmp, path).map_err(|e| format!("Error reemplazando archivo: {e}"))?;
    Ok(())
}

pub fn load_accounts() -> Result<AccountsStore, String> {
    let path = ensure_data_dir()?.join(FILE_NAME);
    if !path.exists() { return Ok(AccountsStore::default()); }
    let raw = fs::read_to_string(&path).map_err(|e| format!("Error leyendo accounts.json: {e}"))?;
    let mut store: AccountsStore = serde_json::from_str(&raw).map_err(|e| format!("accounts.json dañado: {e}"))?;
    let valid_active = store.active_account_id.as_ref().is_some_and(|id| store.accounts.iter().any(|a| &a.id == id));
    if !valid_active {
        store.active_account_id = store.accounts.first().map(|a| a.id.clone());
    }
    Ok(store)
}

fn persist(store: &AccountsStore) -> Result<(), String> {
    let dir = ensure_data_dir()?;
    let json = serde_json::to_string_pretty(store).map_err(|e| format!("Error serializando cuentas: {e}"))?;
    atomic_write(&dir.join(FILE_NAME), &dir.join(TMP_NAME), json.as_bytes())
}

fn b64_val(b: u8) -> Option<u8> {
    match b {
        b'A'..=b'Z' => Some(b - b'A'),
        b'a'..=b'z' => Some(b - b'a' + 26),
        b'0'..=b'9' => Some(b - b'0' + 52),
        b'+' => Some(62),
        b'/' => Some(63),
        _ => None,
    }
}

fn decode_b64(input: &str) -> Result<Vec<u8>, String> {
    let payload = input.split_once("base64,").map(|(_, r)| r).unwrap_or(input);
    let data: Vec<u8> = payload.bytes().filter(|b| !b.is_ascii_whitespace()).collect();
    if data.is_empty() || data.len() % 4 != 0 { return Err("Formato base64 inválido.".into()); }
    let mut out = Vec::with_capacity((data.len() / 4) * 3);
    for ch in data.chunks_exact(4) {
        let a = b64_val(ch[0]).ok_or_else(|| "Base64 inválido.".to_string())?;
        let b = b64_val(ch[1]).ok_or_else(|| "Base64 inválido.".to_string())?;
        out.push((a << 2) | (b >> 4));
        if ch[2] != b'=' {
            let c = b64_val(ch[2]).ok_or_else(|| "Base64 inválido.".to_string())?;
            out.push((b << 4) | (c >> 2));
            if ch[3] != b'=' {
                let d = b64_val(ch[3]).ok_or_else(|| "Base64 inválido.".to_string())?;
                out.push((c << 6) | d);
            }
        }
    }
    Ok(out)
}

fn encode_b64(bytes: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(((bytes.len() + 2) / 3) * 4);
    for ch in bytes.chunks(3) {
        let b0 = ch[0] as usize;
        let b1 = if ch.len() > 1 { ch[1] as usize } else { 0 };
        let b2 = if ch.len() > 2 { ch[2] as usize } else { 0 };
        out.push(T[b0 >> 2] as char);
        out.push(T[((b0 & 0x03) << 4) | (b1 >> 4)] as char);
        out.push(if ch.len() > 1 { T[((b1 & 0x0f) << 2) | (b2 >> 6)] as char } else { '=' });
        out.push(if ch.len() > 2 { T[b2 & 0x3f] as char } else { '=' });
    }
    out
}

fn write_skin(id: &str, b64: &str) -> Result<String, String> {
    let safe_id = sanitize_id(id)?;
    let bytes = decode_b64(b64)?;
    if bytes.len() < 24 || bytes.len() > MAX_SKIN_BYTES { return Err("La skin debe ser PNG de hasta 2 MB.".into()); }
    if bytes[0..8] != PNG_SIG || &bytes[12..16] != b"IHDR" { return Err("El archivo no es un PNG válido.".into()); }
    let w = u32::from_be_bytes([bytes[16], bytes[17], bytes[18], bytes[19]]);
    let h = u32::from_be_bytes([bytes[20], bytes[21], bytes[22], bytes[23]]);
    if w != 64 || (h != 64 && h != 32) { return Err("La skin debe medir 64x64 o 64x32 píxeles.".into()); }
    let dir = ensure_skins_dir()?;
    let target = dir.join(format!("{safe_id}.png"));
    let tmp = dir.join(format!("{safe_id}.png.tmp"));
    atomic_write(&target, &tmp, &bytes)?;
    Ok(target.to_string_lossy().into_owned())
}

pub fn preview_offline_identity(username: &str) -> Result<OfflineIdentity, String> {
    let clean = validate_username(username)?;
    let (uuid, skin) = offline_uuid_v3(&clean);
    Ok(OfflineIdentity { uuid, default_skin: skin.to_string() })
}

pub fn create_offline_account(username: &str, skin_base64: Option<String>) -> Result<AccountsStore, String> {
    let clean = validate_username(username)?;
    let mut store = load_accounts()?;
    if store.accounts.iter().any(|a| a.username.eq_ignore_ascii_case(&clean)) {
        return Err("Ya existe una cuenta con ese nombre.".into());
    }
    let (uuid, default_skin) = offline_uuid_v3(&clean);
    let skin_path = match skin_base64 {
        Some(d) if !d.trim().is_empty() => Some(write_skin(&uuid, &d)?),
        _ => None,
    };
    store.accounts.push(Account {
        id: uuid.clone(),
        username: clean,
        account_type: "offline".into(),
        default_skin: default_skin.into(),
        has_custom_skin: skin_path.is_some(),
        skin_path,
        created_at: now_secs(),
    });
    store.active_account_id = Some(uuid);
    persist(&store)?;
    Ok(store)
}

pub fn set_active_account(account_id: &str) -> Result<AccountsStore, String> {
    let id = sanitize_id(account_id)?;
    let mut store = load_accounts()?;
    if !store.accounts.iter().any(|a| a.id == id) { return Err("Cuenta no encontrada.".into()); }
    store.active_account_id = Some(id);
    persist(&store)?;
    Ok(store)
}

pub fn set_account_skin(account_id: &str, skin_base64: &str) -> Result<AccountsStore, String> {
    let id = sanitize_id(account_id)?;
    let mut store = load_accounts()?;
    let idx = store.accounts.iter().position(|a| a.id == id).ok_or_else(|| "Cuenta no encontrada.".to_string())?;
    let path = write_skin(&id, skin_base64)?;
    store.accounts[idx].has_custom_skin = true;
    store.accounts[idx].skin_path = Some(path);
    persist(&store)?;
    Ok(store)
}

pub fn delete_account(account_id: &str) -> Result<AccountsStore, String> {
    let id = sanitize_id(account_id)?;
    let mut store = load_accounts()?;
    let prev = store.accounts.len();
    store.accounts.retain(|a| a.id != id);
    if store.accounts.len() == prev { return Err("Cuenta no encontrada.".into()); }
    if let Ok(dir) = ensure_skins_dir() {
        let p = dir.join(format!("{id}.png"));
        if p.exists() { let _ = fs::remove_file(&p); }
    }
    if store.active_account_id.as_deref() == Some(id.as_str()) {
        store.active_account_id = store.accounts.first().map(|a| a.id.clone());
    }
    persist(&store)?;
    Ok(store)
}

pub fn read_account_skin_data_url(account_id: &str) -> Result<Option<String>, String> {
    let id = sanitize_id(account_id)?;
    let path = ensure_skins_dir()?.join(format!("{id}.png"));
    if !path.exists() { return Ok(None); }
    let bytes = fs::read(&path).map_err(|e| format!("No se pudo leer la skin: {e}"))?;
    Ok(Some(format!("data:image/png;base64,{}", encode_b64(&bytes))))
}