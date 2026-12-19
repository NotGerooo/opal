import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { GlassSurface } from "./ui";
import { AccountCreateForm } from "./AccountCreateForm";
import type { AccountsStore } from "../lib/accounts";
import type { Messages } from "../i18n";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
const INTRO_DURATION_MS = 3400;

interface WelcomeFlowProps {
  messages: Messages;
  onComplete: (
    store: AccountsStore,
    newAccountId: string,
    skinDataUrl: string | null,
  ) => void;
}

/** Primera ejecución: animación de ópalo saltable -> nombre -> skin. */
export function WelcomeFlow({ messages, onComplete }: WelcomeFlowProps) {
  const [stage, setStage] = useState<"intro" | "form">(() => {
    if (typeof window !== "undefined") {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "form"
        : "intro";
    }
    return "intro";
  });

  const skipIntro = useCallback(() => {
    setStage("form");
  }, []);

  useEffect(() => {
    if (stage !== "intro") return undefined;

    const timer = window.setTimeout(skipIntro, INTRO_DURATION_MS);
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      skipIntro();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [stage, skipIntro]);

  return (
    <div className="relative z-20 flex h-full w-full items-center justify-center px-6 pb-8 pt-2">
      <AnimatePresence mode="wait">
        {stage === "intro" ? (
          <motion.button
            key="welcome-intro"
            type="button"
            onClick={skipIntro}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            aria-label={messages.welcome.skipHint}
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-7 bg-transparent focus-visible:outline-none"
          >
            {/* Forma geométrica sobria de ópalo */}
            <svg
              width="144"
              height="168"
              viewBox="0 0 120 140"
              fill="none"
              aria-hidden="true"
              className="text-[var(--text-primary)]"
            >
              <motion.path
                d="M60 10 L104 44 L92 104 L60 130 L28 104 L16 44 Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 0.92 }}
                transition={{ duration: 1.5, ease: EASE_OUT_EXPO }}
              />
              <motion.path
                d="M60 10 L60 130 M16 44 L104 44 M28 104 L92 104"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeOpacity="0.34"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.45, duration: 1.1, ease: EASE_OUT_EXPO }}
              />
              <motion.path
                d="M60 32 L82 54 L76 92 L60 108 L44 92 L38 54 Z"
                fill="currentColor"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 0.1, scale: 1 }}
                transition={{ delay: 0.75, duration: 1.0, ease: EASE_OUT_EXPO }}
                style={{ transformOrigin: "60px 70px" }}
              />
              <motion.path
                d="M60 32 L82 54 L76 92 L60 108 L44 92 L38 54 Z"
                stroke="currentColor"
                strokeWidth="1.15"
                strokeOpacity="0.7"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: 0.55, duration: 1.2, ease: EASE_OUT_EXPO }}
              />
            </svg>

            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.85, ease: EASE_OUT_EXPO }}
              className="font-display text-[52px] leading-none font-medium tracking-[-0.035em] text-[var(--text-primary)]"
            >
              {messages.appName}
            </motion.span>

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 0.6 }}
              className="text-[12px] tracking-[0.02em] text-[var(--text-muted)]"
            >
              {messages.welcome.skipHint}
            </motion.span>
          </motion.button>
        ) : (
          <motion.div
            key="welcome-form"
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
            className="flex w-full max-w-[440px] flex-col items-center gap-5"
          >
            <GlassSurface variant="elevated" className="w-full p-7">
              <AccountCreateForm
                messages={messages}
                existingUsernames={[]}
                onCreated={onComplete}
              />
            </GlassSurface>

            <p className="text-[11.5px] text-[var(--text-muted)]">
              {messages.legal.disclaimer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}