import { useRef, useState } from "react";
import { Check, CheckCircle, Plus, Trash, UploadSimple, WarningCircle } from "@phosphor-icons/react";
import { Button, GlassSurface, IconButton, Modal } from "../components/ui";
import { SkinHeadCanvas } from "../components/SkinHeadCanvas";
import { deleteAccount, getAccountAvatarSrc, setAccountSkin, validateSkinFile, type Account, type AccountsStore } from "../lib/accounts";
import type { Messages } from "../i18n";

interface AccountPageProps {
  messages: Messages;
  store: AccountsStore;
  activeAccount: Account | null;
  skinCache: Record<string, string>;
  appVersion: string;
  onSelectAccount: (accountId: string) => void;
  onAccountUpdated: (store: AccountsStore, accountId: string, skinDataUrl: string) => void;
  onAccountDeleted: (store: AccountsStore, deletedId: string) => void;
  onCreateAccount: () => void;
}

export function AccountPage({
  messages, store, activeAccount, skinCache, appVersion,
  onSelectAccount, onAccountUpdated, onAccountDeleted, onCreateAccount,
}: AccountPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Account | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<"idle" | "saved" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSkin(file: File | null | undefined) {
    const id = targetId ?? activeAccount?.id;
    if (!file || !id) return;
    setBusy(true); setFeedback("idle"); setErrorMsg(null);
    try {
      const parsed = await validateSkinFile(file);
      const updated = await setAccountSkin(id, parsed.base64);
      onAccountUpdated(updated, id, parsed.dataUrl);
      setFeedback("saved");
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setFeedback("error");
      setErrorMsg(code === "INVALID_SIZE" ? messages.welcome.skinInvalidSize : code === "INVALID_TYPE" ? messages.welcome.skinInvalidType : messages.welcome.skinSaveError);
    } finally {
      setBusy(false); setTargetId(null);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true); setErrorMsg(null);
    try {
      const updated = await deleteAccount(pendingDelete.id);
      onAccountDeleted(updated, pendingDelete.id);
      setPendingDelete(null);
    } catch {
      setFeedback("error");
      setErrorMsg(messages.accounts.deleteError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="opal-scroll flex h-full w-full justify-center overflow-y-auto px-8 pb-8 pt-14">
      <div className="flex w-full max-w-[640px] flex-col gap-6 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">{messages.account.eyebrow}</span>
            <h1 className="font-display text-[26px] leading-[1.15] font-medium tracking-[-0.02em] text-[var(--text-primary)]">{messages.account.title}</h1>
            <p className="text-[13.5px] text-[var(--text-secondary)]">{messages.account.description}</p>
          </div>
          <Button variant="primary" size="sm" leftIcon={<Plus size={14} weight="regular" />} onClick={onCreateAccount}>
            {messages.accounts.createNew}
          </Button>
        </div>

        {feedback === "saved" ? (
          <p className="flex items-center gap-1.5 text-[12.5px] text-[var(--state-success)]"><CheckCircle size={14} weight="regular" /><span>{messages.accounts.skinUpdated}</span></p>
        ) : feedback === "error" && errorMsg ? (
          <p className="flex items-start gap-1.5 text-[12.5px] text-[var(--state-error)]"><WarningCircle size={14} weight="regular" className="mt-0.5 shrink-0" /><span>{errorMsg}</span></p>
        ) : null}

        <GlassSurface className="flex flex-col divide-y divide-[var(--divider-color)]">
          {store.accounts.length === 0 ? (
            <div className="px-5 py-6 text-[13px] text-[var(--text-muted)]">{messages.account.emptyState}</div>
          ) : (
            store.accounts.map((account) => {
              const isActive = account.id === activeAccount?.id;
              return (
                <div key={account.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--bg-solid)]">
                      <SkinHeadCanvas src={getAccountAvatarSrc(account, skinCache)} size={36} alt={account.username} />
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[14.5px] font-medium text-[var(--text-primary)]">{account.username}</span>
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--glass-bg-active)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-primary)]">
                            <Check size={10} weight="regular" />{messages.accounts.active}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[12px] text-[var(--text-muted)]">
                        {account.accountType === "microsoft" ? messages.accounts.microsoft : messages.accounts.offline}
                        {" · "}
                        {account.hasCustomSkin ? messages.accounts.customSkinNote : messages.accounts.defaultSkinNote}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!isActive ? <Button variant="secondary" size="sm" onClick={() => onSelectAccount(account.id)}>{messages.accounts.useAccount}</Button> : null}
                    {account.accountType === "offline" ? (
                      <Button variant="ghost" size="sm" disabled={busy} leftIcon={<UploadSimple size={14} weight="regular" />} onClick={() => { setTargetId(account.id); fileRef.current?.click(); }}>
                        {messages.accounts.changeSkin}
                      </Button>
                    ) : null}
                    <IconButton size="sm" variant="ghost" disabled={busy} aria-label={messages.common.delete} title={messages.common.delete} onClick={() => setPendingDelete(account)} icon={<Trash size={14} weight="regular" />} />
                  </div>
                </div>
              );
            })
          )}
        </GlassSurface>

        <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11.5px] text-[var(--text-muted)]">
          <span>{messages.legal.disclaimer}</span>
          <span className="tabular-nums">{messages.accounts.versionPrefix}{appVersion}</span>
        </footer>

        <input ref={fileRef} type="file" accept="image/png" className="hidden" onChange={(e) => { void handleSkin(e.target.files?.[0]); e.target.value = ""; }} />
      </div>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title={messages.accounts.deleteTitle}
        description={pendingDelete?.username}
        closeLabel={messages.common.close}
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setPendingDelete(null)}>{messages.common.cancel}</Button>
            <Button variant="danger" size="sm" loading={busy} onClick={() => void confirmDelete()}>{messages.accounts.deleteConfirm}</Button>
          </>
        }
      >
        <p>{messages.accounts.deleteDescription}</p>
      </Modal>
    </div>
  );
}