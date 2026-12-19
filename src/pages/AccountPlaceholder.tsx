import { User } from "@phosphor-icons/react";
import { GlassSurface } from "../components/ui";
import type { Messages } from "../i18n";

interface AccountPlaceholderProps {
  messages: Messages;
}

/** Vista base de Cuenta con aviso legal discreto. */
export function AccountPlaceholder({ messages }: AccountPlaceholderProps) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-5 p-8">
      <GlassSurface className="flex w-full max-w-[440px] flex-col gap-4 p-7">
        <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--glass-border)] bg-[var(--control-bg)] text-[var(--text-secondary)]">
          <User size={19} weight="regular" />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {messages.account.eyebrow}
          </span>
          <h1 className="font-display text-[24px] leading-[1.15] font-medium tracking-[-0.02em] text-[var(--text-primary)]">
            {messages.account.title}
          </h1>
          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            {messages.account.description}
          </p>
        </div>

        <div className="border-t border-[var(--divider-color)] pt-3.5 text-[12px] text-[var(--text-muted)]">
          {messages.account.emptyState}
        </div>
      </GlassSurface>

      <p className="text-[11.5px] text-[var(--text-muted)]">
        {messages.legal.disclaimer}
      </p>
    </div>
  );
}