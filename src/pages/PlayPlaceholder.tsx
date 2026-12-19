import { ArrowRight, Palette, SlidersHorizontal } from "@phosphor-icons/react";
import { Button, GlassSurface } from "../components/ui";
import type { Messages } from "../i18n";
import type { AppRoute } from "../components/Sidebar";

interface PlayPlaceholderProps {
  messages: Messages;
  onNavigate: (route: AppRoute) => void;
}

/** Vista base de Jugar mientras llega el menú definitivo en la Fase 3. */
export function PlayPlaceholder({ messages, onNavigate }: PlayPlaceholderProps) {
  return (
    <div className="flex h-full w-full items-center justify-center p-8">
      <GlassSurface className="flex w-full max-w-[460px] flex-col gap-6 p-7">
        <div className="flex flex-col gap-2">
          <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {messages.play.eyebrow}
          </span>
          <h1 className="font-display text-[28px] leading-[1.12] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
            {messages.play.title}
          </h1>
          <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
            {messages.play.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="primary"
            leftIcon={<SlidersHorizontal size={15} weight="regular" />}
            rightIcon={<ArrowRight size={14} weight="regular" />}
            onClick={() => onNavigate("settings")}
          >
            {messages.play.openSettings}
          </Button>

          {import.meta.env.DEV ? (
            <Button
              variant="secondary"
              leftIcon={<Palette size={15} weight="regular" />}
              onClick={() => onNavigate("showcase")}
            >
              {messages.play.openShowcase}
            </Button>
          ) : null}
        </div>
      </GlassSurface>
    </div>
  );
}