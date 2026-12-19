import { invoke } from "@tauri-apps/api/core";

export type DefaultSkinKind = "steve" | "alex";
export type AccountType = "offline" | "microsoft";

export interface Account {
  id: string;
  username: string;
  accountType: AccountType;
  defaultSkin: DefaultSkinKind;
  hasCustomSkin: boolean;
  skinPath: string | null;
  createdAt: number;
}

export interface AccountsStore {
  activeAccountId: string | null;
  accounts: Account[];
}

export interface OfflineIdentity {
  uuid: string;
  defaultSkin: DefaultSkinKind;
}

export const EMPTY_ACCOUNTS_STORE: AccountsStore = {
  activeAccountId: null,
  accounts: [],
};

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username.trim());
}

export function getDefaultSkinUrl(skin: DefaultSkinKind): string {
  return skin === "alex" ? "/skins/alex.png" : "/skins/steve.png";
}

export function getAccountAvatarSrc(
  account: Account,
  skinCache: Record<string, string>,
): string {
  if (account.hasCustomSkin && skinCache[account.id]) {
    return skinCache[account.id];
  }
  return getDefaultSkinUrl(account.defaultSkin);
}

export function getActiveAccount(store: AccountsStore): Account | null {
  if (store.accounts.length === 0) return null;
  if (store.activeAccountId) {
    const match = store.accounts.find((a) => a.id === store.activeAccountId);
    if (match) return match;
  }
  return store.accounts[0] ?? null;
}

function browserFallbackIdentity(username: string): OfflineIdentity {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) | 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(8, "0");
  return {
    uuid: `${hex}-0000-3000-8000-000000000000`,
    defaultSkin: (Math.abs(hash) & 1) === 1 ? "alex" : "steve",
  };
}

export async function getAccounts(): Promise<AccountsStore> {
  try {
    return await invoke<AccountsStore>("get_accounts");
  } catch {
    return EMPTY_ACCOUNTS_STORE;
  }
}

export async function previewOfflineUuid(
  username: string,
): Promise<OfflineIdentity> {
  try {
    return await invoke<OfflineIdentity>("preview_offline_uuid", { username });
  } catch {
    return browserFallbackIdentity(username);
  }
}

export async function createOfflineAccount(
  username: string,
  skinBase64: string | null,
): Promise<AccountsStore> {
  return invoke<AccountsStore>("create_offline_account", {
    username,
    skinBase64,
  });
}

export async function setActiveAccount(
  accountId: string,
): Promise<AccountsStore> {
  return invoke<AccountsStore>("set_active_account", { accountId });
}

export async function setAccountSkin(
  accountId: string,
  skinBase64: string,
): Promise<AccountsStore> {
  return invoke<AccountsStore>("set_account_skin", {
    accountId,
    skinBase64,
  });
}

export async function getAccountSkinDataUrl(
  accountId: string,
): Promise<string | null> {
  try {
    return await invoke<string | null>("get_account_skin_data_url", {
      accountId,
    });
  } catch {
    return null;
  }
}

export function validateSkinFile(file: File): Promise<{
  dataUrl: string;
  base64: string;
}> {
  const isPng =
    file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
  if (!isPng) {
    return Promise.reject(new Error("INVALID_TYPE"));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("READ_ERROR"));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        reject(new Error("READ_ERROR"));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error("INVALID_TYPE"));
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (w !== 64 || (h !== 64 && h !== 32)) {
          reject(new Error("INVALID_SIZE"));
          return;
        }
        const marker = "base64,";
        const idx = result.indexOf(marker);
        const base64 = idx >= 0 ? result.slice(idx + marker.length) : result;
        resolve({ dataUrl: result, base64 });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}