import {
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { Button, TextField } from "./ui";
import { SkinHeadCanvas } from "./SkinHeadCanvas";
import {
  createOfflineAccount,
  getDefaultSkinUrl,
  isValidUsername,
  previewOfflineUuid,
  validateSkinFile,
  type AccountsStore,
  type OfflineIdentity,
} from "../lib/accounts";
import type { Messages } from "../i18n";

const EASE_OUT_QUART = [0.22, 1, 0.36, 1] as const;

interface AccountCreateFormProps {
  messages: Messages;
  existingUsernames: string[];
  compact?: boolean;
  onCreated: (
    store: AccountsStore,
    newAccountId: string,
    skinDataUrl: string | null,
  ) => void;
}

/** Flujo compartido de creación de cuenta offline (nombre -> skin). */
export function AccountCreateForm({
  messages,
  existingUsernames,
  compact = false,
  onCreated,
}: AccountCreateFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"name" | "skin">("name");
  const [username, setUsername] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [checkingName, setCheckingName] = useState(false);

  const [identity, setIdentity] = useState<OfflineIdentity | null>(null);
  const [skinDataUrl, setSkinDataUrl] = useState<string | null>(null);
  const [skinBase64, setSkinBase64] = useState<string | null>(null);
  const [skinError, setSkinError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleNameSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = username.trim();

    if (!isValidUsername(trimmed)) {
      setNameError(messages.welcome.nameInvalid);
      return;
    }

    const exists = existingUsernames.some(
      (name) => name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) {
      setNameError(messages.welcome.nameDuplicate);
      return;
    }

    setNameError(null);
    setCheckingName(true);
    try {
      const resolved = await previewOfflineUuid(trimmed);
      setIdentity(resolved);
      setUsername(trimmed);
      setStep("skin");
    } finally {
      setCheckingName(false);
    }
  }

  async function handleFileSelected(file: File | null | undefined) {
    if (!file) return;
    setSkinError(null);
    try {
      const parsed = await validateSkinFile(file);
      setSkinDataUrl(parsed.dataUrl);
      setSkinBase64(parsed.base64);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "INVALID_SIZE") {
        setSkinError(messages.welcome.skinInvalidSize);
      } else {
        setSkinError(messages.welcome.skinInvalidType);
      }
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    void handleFileSelected(file);
  }

  async function handleFinish(useCustomSkin: boolean) {
    if (submitting) return;
    setSubmitting(true);
    setSkinError(null);
    try {
      const chosenBase64 = useCustomSkin ? skinBase64 : null;
      const store = await createOfflineAccount(username.trim(), chosenBase64);
      const newId = store.activeAccountId ?? "";
      onCreated(store, newId, useCustomSkin ? skinDataUrl : null);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setSkinError(message || messages.welcome.skinSaveError);
    } finally {
      setSubmitting(false);
    }
  }

  const defaultSkin = identity?.defaultSkin ?? "steve";
  const previewSrc = skinDataUrl ?? getDefaultSkinUrl(defaultSkin);
  const defaultSkinName =
    defaultSkin === "alex" ? messages.welcome.alex : messages.welcome.steve;

  return (
    <div className="flex w-full flex-col">
      <AnimatePresence mode="wait">
        {step === "name" ? (
          <motion.form
            key="step-name"
            onSubmit={handleNameSubmit}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: EASE_OUT_QUART }}
            className="flex flex-col gap-5"
          >
            {!compact ? (
              <div className="flex flex-col gap-1.5">
                <h1 className="font-display text-[30px] leading-[1.1] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
                  {messages.welcome.nameTitle}
                </h1>
                <p className="text-[14px] text-[var(--text-secondary)]">
                  {messages.welcome.nameSubtitle}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-[19px] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
                  {messages.welcome.nameTitle}
                </h3>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {messages.welcome.nameSubtitle}
                </p>
              </div>
            )}

            <TextField
              autoFocus
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder={messages.welcome.namePlaceholder}
              hint={nameError ? undefined : messages.welcome.nameHint}
              error={nameError ?? undefined}
              maxLength={16}
              autoComplete="off"
              spellCheck={false}
            />

            <div className="flex flex-col gap-2.5 pt-1">
              <Button
                type="submit"
                variant="primary"
                size={compact ? "md" : "lg"}
                fullWidth
                loading={checkingName}
                rightIcon={<ArrowRight size={15} weight="regular" />}
              >
                {messages.welcome.offlineButton}
              </Button>

              <Button
                type="button"
                variant="secondary"
                size={compact ? "md" : "lg"}
                fullWidth
                disabled
                leftIcon={
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 14 14"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect x="0.5" y="0.5" width="5.8" height="5.8" fill="currentColor" opacity="0.85" />
                    <rect x="7.7" y="0.5" width="5.8" height="5.8" fill="currentColor" opacity="0.65" />
                    <rect x="0.5" y="7.7" width="5.8" height="5.8" fill="currentColor" opacity="0.65" />
                    <rect x="7.7" y="7.7" width="5.8" height="5.8" fill="currentColor" opacity="0.85" />
                  </svg>
                }
              >
                {messages.welcome.microsoftButton} — {messages.welcome.microsoftSoon}
              </Button>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="step-skin"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: EASE_OUT_QUART }}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-col gap-1">
              <h2 className={`font-display font-medium tracking-[-0.02em] text-[var(--text-primary)] ${compact ? "text-[19px]" : "text-[26px]"}`}>
                {messages.welcome.skinTitle}
              </h2>
              <p className="text-[13.5px] text-[var(--text-secondary)]">
                {messages.welcome.skinSubtitle}
              </p>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={[
                "flex items-center gap-4 rounded-[var(--radius-surface)] border border-dashed p-4 transition-colors duration-[var(--duration-fast)]",
                dragging
                  ? "border-[var(--glass-border-strong)] bg-[var(--glass-bg-active)]"
                  : "border-[var(--glass-border-strong)] bg-[var(--control-bg)]",
              ].join(" ")}
            >
              <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--bg-solid)]">
                <SkinHeadCanvas
                  src={previewSrc}
                  size={56}
                  alt={username}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                    {username}
                  </span>
                  <span className="text-[12px] text-[var(--text-muted)]">
                    {skinDataUrl
                      ? messages.accounts.customSkinNote
                      : `${messages.welcome.defaultSkinLabel}: ${defaultSkinName}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={<UploadSimple size={14} weight="regular" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {skinDataUrl
                      ? messages.welcome.skinChange
                      : messages.welcome.skinPick}
                  </Button>
                  <span className="text-[11.5px] text-[var(--text-muted)]">
                    {messages.welcome.skinDrop}
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleFileSelected(file);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>

            {skinError ? (
              <p className="flex items-start gap-1.5 text-[12px] leading-snug text-[var(--state-error)]">
                <WarningCircle size={13} weight="regular" className="mt-0.5 shrink-0" />
                <span>{skinError}</span>
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={<ArrowLeft size={14} weight="regular" />}
                disabled={submitting}
                onClick={() => {
                  setStep("name");
                  setSkinError(null);
                }}
              >
                {messages.common.back}
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  loading={submitting && !skinDataUrl}
                  disabled={submitting && Boolean(skinDataUrl)}
                  onClick={() => void handleFinish(false)}
                >
                  {messages.welcome.skipSkin}
                </Button>

                {skinDataUrl ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    loading={submitting}
                    onClick={() => void handleFinish(true)}
                  >
                    {messages.welcome.continueWithSkin}
                  </Button>
                ) : null}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}