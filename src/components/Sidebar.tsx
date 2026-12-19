import { motion } from "motion/react";
import { GearSix, Palette, Play, User } from "@phosphor-icons/react";
import { Tooltip } from "./ui";
import type { Messages } from "../i18n";

export type AppRoute = "play" | "account" | "settings" | "showcase";

interface SidebarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  messages: Messages;
}

interface NavItem {
  id: AppRoute;
  label: string;
  renderIcon: (active: boolean) => React.ReactNode;
}

/** Barra lateral estrecha: Jugar y Cuenta arriba; Ajustes abajo. */
export function Sidebar({ activeRoute, onNavigate, messages }: SidebarProps) {
  const topItems: NavItem[] = [
    {
      id: "play",
      label: messages.nav.play,
      renderIcon: (active) => (
        <Play size={19} weight={active ? "fill" : "regular"} />
      ),
    },
    {
      id: "account",
      label: messages.nav.account,
      renderIcon: (active) => (
        <User size={19} weight={active ? "fill" : "regular"} />
      ),
    },
  ];

  const bottomItems: NavItem[] = [
    ...(import.meta.env.DEV
      ? [
          {
            id: "showcase" as AppRoute,
            label: messages.nav.designSystem,
            renderIcon: (active: boolean) => (
              <Palette size={19} weight={active ? "fill" : "regular"} />
            ),
          },
        ]
      : []),
    {
      id: "settings",
      label: messages.nav.settings,
      renderIcon: (active) => (
        <GearSix size={19} weight={active ? "fill" : "regular"} />
      ),
    },
  ];

  function renderNavButton(item: NavItem) {
    const active = activeRoute === item.id;
    return (
      <Tooltip key={item.id} content={item.label} placement="right" delayMs={180}>
        <button
          type="button"
          onClick={() => onNavigate(item.id)}
          aria-label={item.label}
          aria-current={active ? "page" : undefined}
          className={[
            "relative flex h-10.5 w-10.5 cursor-pointer items-center justify-center rounded-[var(--radius-control)] transition-[background-color,color,transform] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)] active:scale-[0.95]",
            active
              ? "text-[var(--text-primary)]"
              : "text-[var(--text-muted)] hover:bg-[var(--glass-bg-hover)] hover:text-[var(--text-secondary)]",
          ].join(" ")}
        >
          {active ? (
            <motion.span
              layoutId="opal-sidebar-active-bg"
              transition={{ type: "spring", stiffness: 460, damping: 36 }}
              className="absolute inset-0 rounded-[var(--radius-control)] border border-[var(--glass-border-strong)] bg-[var(--glass-bg-active)]"
            />
          ) : null}
          {active ? (
            <motion.span
              layoutId="opal-sidebar-active-pill"
              transition={{ type: "spring", stiffness: 460, damping: 36 }}
              className="absolute -left-[13px] top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-full bg-[var(--text-primary)]"
            />
          ) : null}
          <span className="relative z-10 flex items-center justify-center">
            {item.renderIcon(active)}
          </span>
        </button>
      </Tooltip>
    );
  }

  return (
    <nav
      aria-label={messages.appName}
      className="opal-sidebar-surface relative z-20 flex w-[var(--sidebar-width)] shrink-0 flex-col items-center justify-between py-4"
    >
      <div className="flex flex-col items-center gap-2">
        {topItems.map(renderNavButton)}
      </div>

      <div className="flex flex-col items-center gap-2">
        {bottomItems.map(renderNavButton)}
      </div>
    </nav>
  );
}