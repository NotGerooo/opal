import { useRef, useState } from "react";
import { CheckCircle, Plus, UploadSimple, WarningCircle } from "@phosphor-icons/react";
import { Button, GlassSurface } from "../components/ui";
import { SkinHeadCanvas } from "../components/SkinHeadCanvas";
import {
  getAccountAvatarSrc,
  setAccountSkin,
  validateSkinFile,
  type Account,
  type AccountsStore,
} from "../lib/accounts";
import type { Messages } from "../i18n";

interface AccountPlaceholderProps {
  messages: Messages;
  activeAccount: Account | null;
  skinCache: Record<string, string>;
  onAccountUpdated: (
    store: AccountsStore,
    accountId: string,
    skinDataUrl: string,
  ) => void;
  onCreateAccount: () => void;
}

/** Vista de Cuenta con perfil local, cambio de skin y aviso legal. */
export function AccountPlaceholder({
  messages,
  activeAccount,
  skinCache,
  onAccountUpdated,
  onCreateAccount,
}: AccountPlaceholderProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<"idle" | "saved" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleChangeSkin(file: File | null | undefined) {
    if (!file || !activeAccount) return;
    setBusy(true);
    setFeedback("idle");
    setErrorMsg(null);
    try {
      const parsed = await validateSkinFile(file);
      const updated = await setAccountSkin(activeAccount.id, parsed.base64);
      onAccountUpdated(updated, activeAccount.id, parsed.dataUrl);
      setFeedback("saved");
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setFeedback("error");
      if (code === "INVALID_SIZE") {
        setErrorMsg(messages.welcome.skinInvalidSize);
      } else if (code === "INVALID_TYPE") {
        setErrorMsg(messages.welcome.skinInvalidType);
      } else {
        setErrorMsg(messages.welcome.skinSaveError);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-5 px-8 pb-8 pt-14">
      <GlassSurface className="flex w-full max-w-[460px] flex-col gap-5 p-7">
        <div className="flex flex-col gap-1">
          <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {messages.account.eyebrow}
          </span>
          <h1 className="font-display text-[25px] leading-[1.15] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {messages.account.title}
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)]">
            {messages.account.description}
          </p>
        </div>

        {activeAccount ? (
          <div className="flex flex-col gap-4 border-t border-[var(--divider-color)] pt-5">
            <div className="flex items-center gap-4">
              <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--bg-solid)]">
                <SkinHeadCanvas
                  src={getAccountAvatarSrc(activeAccount, skinCache)}
                  size={52}
                  alt={activeAccount.username}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-display text-[20px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  {activeAccount.username}
                </span>
                <span className="text-[12px] text-[var(--text-muted)]">
                  {activeAccount.accountType === "microsoft"
                    ? messages.accounts.microsoft
                    : messages.accounts.offline}
                  {" · "}
                  {activeAccount.hasCustomSkin
                    ? messages.accounts.customSkinNote
                    : messages.accounts.defaultSkinNote}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1 rounded-[var(--radius-control)] border border-[var(--divider-color)] bg-[var(--control-bg)] px-3.5 py-2.5">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                {messages.accounts.uuidLabel}
              </span>
              <span className="select-text truncate font-mono text-[12px] text-[var(--text-secondary)]">
                {activeAccount.id}
              </span>
            </div>

            {feedback === "saved" ? (
              <p className="flex items-center gap-1.5 text-[12px] text-[var(--state-success)]">
                <CheckCircle size={14} weight="regular" />
                <span>{messages.accounts.skinUpdated}</span>
              </p>
            ) : feedback === "error" && errorMsg ? (
              <p className="flex items-start gap-1.5 text-[12px] text-[var(--state-error)]">
                <WarningCircle size={14} weight="regular" className="mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                loading={busy}
                leftIcon={<UploadSimple size={14} weight="regular" />}
                onClick={() => fileRef.current?.click()}
              >
                {messages.accounts.changeSkin}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Plus size={14} weight="regular" />}
                onClick={onCreateAccount}
              >
                {messages.accounts.createNew}
              </Button>

              <input
                ref={fileRef}
                type="file"
                accept="image/png"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void handleChangeSkin(file);
                  e.target.value = "";
                }}
              />
            </div>
          </div>
        ) : (
          <div className="border-t border-[var(--divider-color)] pt-3.5 text-[12px] text-[var(--text-muted)]">
            {messages.account.emptyState}
          </div>
        )}
      </GlassSurface>

      <p className="text-[11.5px] text-[var(--text-muted)]">
        {messages.legal.disclaimer}
      </p>
    </div>
  );
}