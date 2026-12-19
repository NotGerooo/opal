use crate::config::app_data_dir;
use crate::md5::offline_uuid_v3;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const ACCOUNTS_FILE_NAME: &str = "accounts.json";
const ACCOUNTS_TMP_NAME: &str = "accounts.json.tmp";
const SKINS_DIR_NAME: &str = "skins";
const MAX_SKIN_BYTES: usize = 2 * 1024 * 1024;
const PNG_SIGNATURE: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a];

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
    fs::create_dir_all(&dir)
        .map_err(|err| format!("No se pudo crear la carpeta de datos de Opal: {err}"))?;
    Ok(dir)
}

fn ensure_skins_dir() -> Result<PathBuf, String> {
    let dir = ensure_data_dir()?.join(SKINS_DIR_NAME);
    fs::create_dir_all(&dir)
        .map_err(|err| format!("No se pudo crear la carpeta de skins: {err}"))?;
    Ok(dir)
}

fn now_unix_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

pub fn validate_username(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    let len = trimmed.len();
    if !(3..=16).contains(&len) {
        return Err("El nombre debe tener entre 3 y 16 caracteres.".to_string());
    }
    if !trimmed
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'_')
    {
        return Err("El nombre solo puede usar letras, números o guion bajo.".to_string());
    }
    Ok(trimmed.to_string())
}

fn sanitize_id(id: &str) -> Result<String, String> {
    let clean = id.trim().to_ascii_lowercase();
    if clean.is_empty()
        || !clean
            .bytes()
            .all(|b| b.is_ascii_hexdigit() || b == b'-')
    {
        return Err("Identificador de cuenta no válido.".to_string());
    }
    Ok(clean)
}

fn atomic_write(path: &Path, tmp_path: &Path, bytes: &[u8]) -> Result<(), String> {
    let mut file = fs::File::create(tmp_path)
        .map_err(|err| format!("No se pudo crear el archivo temporal: {err}"))?;
    file.write_all(bytes)
        .map_err(|err| format!("No se pudo escribir el archivo temporal: {err}"))?;
    file.flush()
        .map_err(|err| format!("No se pudo finalizar la escritura: {err}"))?;
    let _ = file.sync_all();
    drop(file);
    fs::rename(tmp_path, path)
        .map_err(|err| format!("No se pudo actualizar el archivo en disco: {err}"))?;
    Ok(())
}

pub fn load_accounts() -> Result<AccountsStore, String> {
    let dir = ensure_data_dir()?;
    let path = dir.join(ACCOUNTS_FILE_NAME);
    if !path.exists() {
        return Ok(AccountsStore::default());
    }

    let content = fs::read_to_string(&path)
        .map_err(|err| format!("No se pudo leer accounts.json: {err}"))?;

    let mut store: AccountsStore = serde_json::from_str(&content)
        .map_err(|err| format!("El archivo accounts.json está dañado: {err}"))?;

    if let Some(ref active_id) = store.active_account_id {
        if !store.accounts.iter().any(|acc| acc.id == *active_id) {
            store.active_account_id = store.accounts.first().map(|acc| acc.id.clone());
        }
    } else if !store.accounts.is_empty() {
        store.active_account_id = store.accounts.first().map(|acc| acc.id.clone());
    }

    Ok(store)
}

fn persist_accounts(store: &AccountsStore) -> Result<(), String> {
    let dir = ensure_data_dir()?;
    let path = dir.join(ACCOUNTS_FILE_NAME);
    let tmp_path = dir.join(ACCOUNTS_TMP_NAME);
    let json = serde_json::to_string_pretty(store)
        .map_err(|err| format!("No se pudo serializar las cuentas: {err}"))?;
    atomic_write(&path, &tmp_path, json.as_bytes())
}

fn decode_base64_char(b: u8) -> Option<u8> {
    match b {
        b'A'..=b'Z' => Some(b - b'A'),
        b'a'..=b'z' => Some(b - b'a' + 26),
        b'0'..=b'9' => Some(b - b'0' + 52),
        b'+' => Some(62),
        b'/' => Some(63),
        _ => None,
    }
}

fn decode_base64(input: &str) -> Result<Vec<u8>, String> {
    let payload = match input.split_once("base64,") {
        Some((_, rest)) => rest,
        None => input,
    };

    let filtered: Vec<u8> = payload
        .bytes()
        .filter(|b| !b.is_ascii_whitespace())
        .collect();

    if filtered.is_empty() || filtered.len() % 4 != 0 {
        return Err("Los datos de la skin no tienen formato válido.".to_string());
    }

    let mut out = Vec::with_capacity((filtered.len() / 4) * 3);
    for chunk in filtered.chunks_exact(4) {
        let a = decode_base64_char(chunk[0])
            .ok_or_else(|| "La skin contiene datos base64 inválidos.".to_string())?;
        let b = decode_base64_char(chunk[1])
            .ok_or_else(|| "La skin contiene datos base64 inválidos.".to_string())?;
        out.push((a << 2) | (b >> 4));

        if chunk[2] != b'=' {
            let c = decode_base64_char(chunk[2])
                .ok_or_else(|| "La skin contiene datos base64 inválidos.".to_string())?;
            out.push((b << 4) | (c >> 2));

            if chunk[3] != b'=' {
                let d = decode_base64_char(chunk[3])
                    .ok_or_else(|| "La skin contiene datos base64 inválidos.".to_string())?;
                out.push((c << 6) | d);
            }
        }
    }

    Ok(out)
}

fn encode_base64(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] =
        b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(((bytes.len() + 2) / 3) * 4);

    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as usize;
        let b1 = if chunk.len() > 1 { chunk[1] as usize } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as usize } else { 0 };

        out.push(TABLE[b0 >> 2] as char);
        out.push(TABLE[((b0 & 0x03) << 4) | (b1 >> 4)] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((b1 & 0x0f) << 2) | (b2 >> 6)] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[b2 & 0x3f] as char);
        } else {
            out.push('=');
        }
    }

    out
}

fn validate_skin_png(bytes: &[u8]) -> Result<(), String> {
    if bytes.len() < 24 || bytes.len() > MAX_SKIN_BYTES {
        return Err("La skin debe ser un archivo PNG válido de hasta 2 MB.".to_string());
    }
    if bytes[0..8] != PNG_SIGNATURE {
        return Err("El archivo seleccionado no es un PNG válido.".to_string());
    }
    if &bytes[12..16] != b"IHDR" {
        return Err("La cabecera del PNG de skin no es válida.".to_string());
    }

    let width = u32::from_be_bytes([bytes[16], bytes[17], bytes[18], bytes[19]]);
    let height = u32::from_be_bytes([bytes[20], bytes[21], bytes[22], bytes[23]]);

    if width != 64 || (height != 64 && height != 32) {
        return Err("La skin debe medir exactamente 64x64 o 64x32 píxeles.".to_string());
    }
    Ok(())
}

fn write_skin_file(account_id: &str, skin_base64: &str) -> Result<String, String> {
    let safe_id = sanitize_id(account_id)?;
    let png_bytes = decode_base64(skin_base64)?;
    validate_skin_png(&png_bytes)?;

    let skins_dir = ensure_skins_dir()?;
    let target = skins_dir.join(format!("{safe_id}.png"));
    let tmp = skins_dir.join(format!("{safe_id}.png.tmp"));
    atomic_write(&target, &tmp, &png_bytes)?;

    Ok(target.to_string_lossy().into_owned())
}

pub fn preview_offline_identity(username: &str) -> Result<OfflineIdentity, String> {
    let clean = validate_username(username)?;
    let (uuid, default_skin) = offline_uuid_v3(&clean);
    Ok(OfflineIdentity {
        uuid,
        default_skin: default_skin.to_string(),
    })
}

pub fn create_offline_account(
    username: &str,
    skin_base64: Option<String>,
) -> Result<AccountsStore, String> {
    let clean = validate_username(username)?;
    let mut store = load_accounts()?;

    if store
        .accounts
        .iter()
        .any(|acc| acc.username.eq_ignore_ascii_case(&clean))
    {
        return Err("Ya existe una cuenta con ese nombre.".to_string());
    }

    let (uuid, default_skin) = offline_uuid_v3(&clean);
    let skin_path = match skin_base64 {
        Some(data) if !data.trim().is_empty() => Some(write_skin_file(&uuid, &data)?),
        _ => None,
    };

    let account = Account {
        id: uuid.clone(),
        username: clean,
        account_type: "offline".to_string(),
        default_skin: default_skin.to_string(),
        has_custom_skin: skin_path.is_some(),
        skin_path,
        created_at: now_unix_secs(),
    };

    store.accounts.push(account);
    store.active_account_id = Some(uuid);
    persist_accounts(&store)?;
    Ok(store)
}

pub fn set_active_account(account_id: &str) -> Result<AccountsStore, String> {
    let safe_id = sanitize_id(account_id)?;
    let mut store = load_accounts()?;
    if !store.accounts.iter().any(|acc| acc.id == safe_id) {
        return Err("No se encontró la cuenta seleccionada.".to_string());
    }
    store.active_account_id = Some(safe_id);
    persist_accounts(&store)?;
    Ok(store)
}

pub fn set_account_skin(
    account_id: &str,
    skin_base64: &str,
) -> Result<AccountsStore, String> {
    let safe_id = sanitize_id(account_id)?;
    let mut store = load_accounts()?;
    let index = store
        .accounts
        .iter()
        .position(|acc| acc.id == safe_id)
        .ok_or_else(|| "No se encontró la cuenta seleccionada.".to_string())?;

    let full_path = write_skin_file(&safe_id, skin_base64)?;
    store.accounts[index].has_custom_skin = true;
    store.accounts[index].skin_path = Some(full_path);
    persist_accounts(&store)?;
    Ok(store)
}

pub fn read_account_skin_data_url(account_id: &str) -> Result<Option<String>, String> {
    let safe_id = sanitize_id(account_id)?;
    let skins_dir = ensure_skins_dir()?;
    let path = skins_dir.join(format!("{safe_id}.png"));
    if !path.exists() {
        return Ok(None);
    }
    let bytes = fs::read(&path)
        .map_err(|err| format!("No se pudo leer la skin guardada: {err}"))?;
    let encoded = encode_base64(&bytes);
    Ok(Some(format!("data:image/png;base64,{encoded}")))
}