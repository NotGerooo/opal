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

export const EMPTY_ACCOUNTS_STORE: AccountsStore = { activeAccountId: null, accounts: [] };
export const isValidUsername = (u: string) => /^[A-Za-z0-9_]{3,16}$/.test(u.trim());
export const getDefaultSkinUrl = (s: DefaultSkinKind) => (s === "alex" ? "/skins/alex.png" : "/skins/steve.png");
export const getAccountAvatarSrc = (a: Account, cache: Record<string, string>) =>
  a.hasCustomSkin && cache[a.id] ? cache[a.id] : getDefaultSkinUrl(a.defaultSkin);

export function getActiveAccount(store: AccountsStore): Account | null {
  if (!store.accounts.length) return null;
  return store.accounts.find((a) => a.id === store.activeAccountId) ?? store.accounts[0] ?? null;
}

export async function getAccounts(): Promise<AccountsStore> {
  try { return await invoke<AccountsStore>("get_accounts"); } catch { return EMPTY_ACCOUNTS_STORE; }
}
export async function previewOfflineUuid(username: string): Promise<OfflineIdentity> {
  try { return await invoke<OfflineIdentity>("preview_offline_uuid", { username }); }
  catch { return { uuid: "00000000-0000-3000-8000-000000000000", defaultSkin: "steve" }; }
}
export const createOfflineAccount = (username: string, skinBase64: string | null) =>
  invoke<AccountsStore>("create_offline_account", { username, skinBase64 });
export const setActiveAccount = (accountId: string) =>
  invoke<AccountsStore>("set_active_account", { accountId });
export const setAccountSkin = (accountId: string, skinBase64: string) =>
  invoke<AccountsStore>("set_account_skin", { accountId, skinBase64 });
export const deleteAccount = (accountId: string) =>
  invoke<AccountsStore>("delete_account", { accountId });
export async function getAccountSkinDataUrl(accountId: string): Promise<string | null> {
  try { return await invoke<string | null>("get_account_skin_data_url", { accountId }); } catch { return null; }
}

export function validateSkinFile(file: File): Promise<{ dataUrl: string; base64: string }> {
  if (!(file.type === "image/png" || file.name.toLowerCase().endsWith(".png"))) {
    return Promise.reject(new Error("INVALID_TYPE"));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("READ_ERROR"));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const img = new Image();
      img.onerror = () => reject(new Error("INVALID_TYPE"));
      img.onload = () => {
        if (img.naturalWidth !== 64 || (img.naturalHeight !== 64 && img.naturalHeight !== 32)) {
          reject(new Error("INVALID_SIZE"));
          return;
        }
        const i = result.indexOf("base64,");
        resolve({ dataUrl: result, base64: i >= 0 ? result.slice(i + 7) : result });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}