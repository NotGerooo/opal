#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
const FALLBACK_RAM_MB: u64 = 8192;

#[cfg(target_os = "windows")]
pub fn system_memory_mb() -> u64 {
    #[repr(C)]
    struct MemoryStatusEx {
        dw_length: u32,
        dw_memory_load: u32,
        ull_total_phys: u64,
        ull_avail_phys: u64,
        ull_total_page_file: u64,
        ull_avail_page_file: u64,
        ull_total_virtual: u64,
        ull_avail_virtual: u64,
        ull_avail_extended_virtual: u64,
    }
    #[link(name = "kernel32")]
    extern "system" {
        fn GlobalMemoryStatusEx(lp_buffer: *mut MemoryStatusEx) -> i32;
    }
    let mut s = MemoryStatusEx {
        dw_length: std::mem::size_of::<MemoryStatusEx>() as u32,
        dw_memory_load: 0,
        ull_total_phys: 0,
        ull_avail_phys: 0,
        ull_total_page_file: 0,
        ull_avail_page_file: 0,
        ull_total_virtual: 0,
        ull_avail_virtual: 0,
        ull_avail_extended_virtual: 0,
    };
    let ok = unsafe { GlobalMemoryStatusEx(&mut s) };
    if ok != 0 && s.ull_total_phys >= 1024 * 1024 * 1024 {
        return s.ull_total_phys / (1024 * 1024);
    }
    FALLBACK_RAM_MB
}

#[cfg(target_os = "linux")]
pub fn system_memory_mb() -> u64 {
    if let Ok(text) = std::fs::read_to_string("/proc/meminfo") {
        for line in text.lines() {
            if let Some(rest) = line.strip_prefix("MemTotal:") {
                if let Some(kb) = rest.split_whitespace().next().and_then(|v| v.parse::<u64>().ok()) {
                    if kb / 1024 >= 1024 {
                        return kb / 1024;
                    }
                }
            }
        }
    }
    FALLBACK_RAM_MB
}

#[cfg(target_os = "macos")]
pub fn system_memory_mb() -> u64 {
    if let Ok(out) = std::process::Command::new("sysctl").args(["-n", "hw.memsize"]).output() {
        if out.status.success() {
            if let Ok(bytes) = String::from_utf8_lossy(&out.stdout).trim().parse::<u64>() {
                if bytes / (1024 * 1024) >= 1024 {
                    return bytes / (1024 * 1024);
                }
            }
        }
    }
    FALLBACK_RAM_MB
}

#[cfg(not(any(target_os = "windows", target_os = "linux", target_os = "macos")))]
pub fn system_memory_mb() -> u64 {
    FALLBACK_RAM_MB
}

#[cfg(target_os = "windows")]
pub fn pick_folder(initial_dir: Option<String>, title: String) -> Result<Option<String>, String> {
    use std::os::windows::process::CommandExt;
    let t = title.replace('\'', "''");
    let init = match initial_dir {
        Some(d) if !d.trim().is_empty() => {
            let e = d.replace('\'', "''");
            format!("if (Test-Path '{e}') {{ $d.SelectedPath = '{e}' }}")
        }
        _ => String::new(),
    };
    let script = format!(
        "Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description = '{t}'; $d.ShowNewFolderButton = $true; {init}; if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {{ [Console]::Out.Write($d.SelectedPath) }}"
    );
    let out = std::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-STA", "-Command", &script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| format!("No se pudo abrir el selector de carpeta: {e}"))?;
    if !out.status.success() {
        return Err("El selector de carpeta no respondió correctamente.".to_string());
    }
    let val = String::from_utf8_lossy(&out.stdout).trim().to_string();
    Ok(if val.is_empty() { None } else { Some(val) })
}

#[cfg(not(target_os = "windows"))]
pub fn pick_folder(_initial_dir: Option<String>, _title: String) -> Result<Option<String>, String> {
    Err("Selector nativo disponible solo en Windows por ahora.".to_string())
}

#[cfg(target_os = "windows")]
pub fn pick_java_file(title: String) -> Result<Option<String>, String> {
    use std::os::windows::process::CommandExt;
    let t = title.replace('\'', "''");
    let script = format!(
        "Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.OpenFileDialog; $d.Title = '{t}'; $d.Filter = 'Java (java.exe;javaw.exe)|java.exe;javaw.exe|Todos (*.*)|*.*'; if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {{ [Console]::Out.Write($d.FileName) }}"
    );
    let out = std::process::Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-STA", "-Command", &script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| format!("No se pudo abrir el selector de Java: {e}"))?;
    if !out.status.success() {
        return Err("El selector de archivo no respondió correctamente.".to_string());
    }
    let val = String::from_utf8_lossy(&out.stdout).trim().to_string();
    Ok(if val.is_empty() { None } else { Some(val) })
}

#[cfg(not(target_os = "windows"))]
pub fn pick_java_file(_title: String) -> Result<Option<String>, String> {
    Err("Selector nativo disponible solo en Windows por ahora.".to_string())
}