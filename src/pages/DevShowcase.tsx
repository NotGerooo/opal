import { useMemo, useState } from "react";
import {
  Bell,
  DownloadSimple,
  Drop,
  GearSix,
  MagnifyingGlass,
  Moon,
  Play,
  Sun,
  Trash,
  User,
} from "@phosphor-icons/react";
import {
  Button,
  Dropdown,
  GlassSurface,
  IconButton,
  LoaderBadge,
  LoaderMark,
  Modal,
  ProgressBar,
  Slider,
  Switch,
  TextField,
  Tooltip,
  type DropdownOption,
} from "../components/ui";
import { LOADER_LIST, type LoaderId } from "../lib/loaders";
import type { ResolvedTheme } from "../lib/settings";
import type { Messages } from "../i18n";

interface DevShowcaseProps {
  messages: Messages;
  resolvedTheme: ResolvedTheme;
  refractionEnabled: boolean;
  onToggleTheme: () => void;
  onToggleRefraction: () => void;
}

/** Página temporal (solo DEV) para revisar Liquid Glass óptico y estados. */
export function DevShowcase({
  messages,
  resolvedTheme,
  refractionEnabled,
  onToggleTheme,
  onToggleRefraction,
}: DevShowcaseProps) {
  const [name, setName] = useState("");
  const [selectedLoader, setSelectedLoader] = useState<LoaderId | null>("fabric");
  const [selectedVersion, setSelectedVersion] = useState<string | null>("1.21.4");
  const [switchOn, setSwitchOn] = useState(true);
  const [switchOff, setSwitchOff] = useState(false);
  const [blurSample, setBlurSample] = useState(22);
  const [memoryGb, setMemoryGb] = useState(4);
  const [modalOpen, setModalOpen] = useState(false);

  const loaderOptions = useMemo<DropdownOption<LoaderId>[]>(
    () =>
      LOADER_LIST.map((item) => ({
        value: item.id,
        label: messages.loaders[item.id],
        accentColor: item.colorVar,
        icon: <LoaderMark loader={item.id} size={14} />,
      })),
    [messages.loaders],
  );

  const versionOptions = useMemo<DropdownOption<string>[]>(
    () => [
      { value: "1.21.4", label: "1.21.4", description: messages.showcase.versionOptions.release },
      { value: "1.21.1", label: "1.21.1", description: messages.showcase.versionOptions.release },
      { value: "1.20.6", label: "1.20.6", description: messages.showcase.versionOptions.release },
      { value: "25w14a", label: "25w14a", description: messages.showcase.versionOptions.snapshot },
      { value: "1.12.2", label: "1.12.2", description: messages.showcase.versionOptions.old },
    ],
    [messages.showcase.versionOptions],
  );

  return (
    <div className="opal-scroll h-full w-full overflow-y-auto px-8 py-7">
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-10 pb-12">
        {/* Encabezado */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--divider-color)] pb-5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="opal-glass-control rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold tracking-[0.06em] text-[var(--text-primary)]">
                {messages.showcase.devBadge}
              </span>
              <span className="text-[11.5px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                {messages.showcase.eyebrow}
              </span>
            </div>
            <h1 className="font-display text-[30px] leading-[1.1] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
              {messages.showcase.title}
            </h1>
            <p className="text-[14px] text-[var(--text-secondary)]">
              {messages.showcase.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Drop size={14} weight={refractionEnabled ? "fill" : "regular"} />}
              onClick={onToggleRefraction}
            >
              {refractionEnabled
                ? messages.showcase.labels.refractionOn
                : messages.showcase.labels.refractionOff}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={
                resolvedTheme === "dark" ? (
                  <Sun size={14} weight="regular" />
                ) : (
                  <Moon size={14} weight="regular" />
                )
              }
              onClick={onToggleTheme}
            >
              {resolvedTheme === "dark"
                ? messages.showcase.labels.themeLight
                : messages.showcase.labels.themeDark}
            </Button>
          </div>
        </div>

        {/* 0. Lentes ópticas directas sobre el panorama */}
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.refraction}
          </h2>
          <p className="text-[12.5px] text-[var(--text-muted)]">
            {messages.showcase.labels.refractionHint}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <GlassSurface
              interactive
              className="flex h-12 items-center gap-2.5 rounded-full px-5 text-[13.5px] font-medium text-[var(--text-primary)]"
            >
              <Drop size={15} weight="regular" />
              <span>{messages.showcase.labels.lensPill}</span>
            </GlassSurface>

            <Button
              variant="secondary"
              size="lg"
              leftIcon={<Play size={14} weight="fill" />}
            >
              {messages.showcase.labels.secondary}
            </Button>

            <IconButton
              variant="secondary"
              size="lg"
              aria-label={messages.showcase.labels.secondary}
              icon={<Bell size={17} weight="regular" />}
            />

            <Button
              variant="primary"
              size="lg"
              leftIcon={<Play size={14} weight="fill" />}
            >
              {messages.showcase.labels.primary}
            </Button>
          </div>
        </section>

        {/* 1. Paleta de loaders */}
        <section className="flex flex-col gap-3.5 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.palette}
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            {LOADER_LIST.map((loader) => (
              <LoaderBadge
                key={loader.id}
                loader={loader.id}
                label={messages.loaders[loader.id]}
                active={selectedLoader === loader.id}
              />
            ))}
          </div>
        </section>

        {/* 2. Superficies de vidrio */}
        <section className="flex flex-col gap-3.5 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.surfaces}
          </h2>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            <GlassSurface variant="subtle" className="p-5 text-[13px] text-[var(--text-secondary)]">
              {messages.showcase.labels.subtle}
            </GlassSurface>
            <GlassSurface variant="default" interactive className="p-5 text-[13px] text-[var(--text-primary)]">
              {messages.showcase.labels.default}
            </GlassSurface>
            <GlassSurface variant="elevated" className="p-5 text-[13px] text-[var(--text-primary)]">
              {messages.showcase.labels.elevated}
            </GlassSurface>
          </div>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            <GlassSurface loading className="p-5 text-[13px] text-[var(--text-secondary)]">
              {messages.showcase.labels.loadingState}
            </GlassSurface>
            <GlassSurface error className="p-5 text-[13px] text-[var(--state-error)]">
              {messages.showcase.labels.errorState}
            </GlassSurface>
            <GlassSurface disabled className="p-5 text-[13px] text-[var(--text-secondary)]">
              {messages.showcase.labels.disabledState}
            </GlassSurface>
          </div>
        </section>

        {/* 3. Botones e íconos */}
        <section className="flex flex-col gap-4 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.buttons}
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" leftIcon={<Play size={14} weight="fill" />}>
              {messages.showcase.labels.primary}
            </Button>
            <Button variant="secondary" leftIcon={<DownloadSimple size={14} weight="regular" />}>
              {messages.showcase.labels.secondary}
            </Button>
            <Button variant="ghost">{messages.showcase.labels.ghost}</Button>
            <Button variant="danger" leftIcon={<Trash size={14} weight="regular" />}>
              {messages.showcase.labels.danger}
            </Button>
            <Button variant="primary" loading>
              {messages.showcase.labels.loadingState}
            </Button>
            <Button variant="secondary" error>
              {messages.showcase.labels.errorState}
            </Button>
            <Button variant="secondary" disabled>
              {messages.showcase.labels.disabledState}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 text-[12px] text-[var(--text-muted)]">
              {messages.showcase.labels.iconButtons}
            </span>
            <IconButton
              variant="primary"
              aria-label={messages.showcase.labels.primary}
              icon={<Play size={15} weight="fill" />}
            />
            <IconButton
              variant="secondary"
              aria-label={messages.showcase.labels.secondary}
              icon={<Bell size={15} weight="regular" />}
            />
            <IconButton
              variant="ghost"
              active
              aria-label={messages.showcase.labels.ghost}
              icon={<GearSix size={15} weight="fill" />}
            />
            <IconButton
              variant="secondary"
              loading
              aria-label={messages.showcase.labels.loadingState}
              icon={<GearSix size={15} weight="regular" />}
            />
            <IconButton
              variant="secondary"
              error
              aria-label={messages.showcase.labels.errorState}
              icon={<Trash size={15} weight="regular" />}
            />
            <IconButton
              variant="secondary"
              disabled
              aria-label={messages.showcase.labels.disabledState}
              icon={<User size={15} weight="regular" />}
            />
          </div>
        </section>

        {/* 4. Campos de texto */}
        <section className="flex flex-col gap-3.5 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.inputs}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label={messages.showcase.labels.playerName}
              placeholder={messages.showcase.labels.playerNamePlaceholder}
              hint={messages.showcase.labels.playerNameHint}
              leftIcon={<MagnifyingGlass size={14} weight="regular" />}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              label={messages.showcase.labels.errorState}
              defaultValue="Mateo 123!"
              error={messages.showcase.labels.playerNameError}
            />
            <TextField
              label={messages.showcase.labels.loadingState}
              defaultValue="NotGerooo"
              loading
            />
            <TextField
              label={messages.showcase.labels.disabledState}
              defaultValue="Alex"
              disabled
            />
          </div>
        </section>

        {/* 5. Selectores / Dropdowns */}
        <section className="flex flex-col gap-3.5 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.dropdowns}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Dropdown
              label={messages.showcase.labels.loaderSelect}
              value={selectedLoader}
              options={loaderOptions}
              searchable
              searchPlaceholder={messages.common.search}
              noResultsText={messages.common.noResults}
              placeholder={messages.showcase.labels.loaderPlaceholder}
              onChange={setSelectedLoader}
            />
            <Dropdown
              label={messages.showcase.labels.versionSelect}
              value={selectedVersion}
              options={versionOptions}
              searchable
              searchPlaceholder={messages.common.search}
              noResultsText={messages.common.noResults}
              placeholder={messages.showcase.labels.versionPlaceholder}
              onChange={setSelectedVersion}
            />
            <Dropdown
              label={messages.showcase.labels.loadingState}
              value={null}
              options={versionOptions}
              loading
              placeholder={messages.common.loading}
              onChange={() => {}}
            />
            <Dropdown
              label={messages.showcase.labels.errorState}
              value={null}
              options={versionOptions}
              error={messages.showcase.labels.progressError}
              placeholder={messages.showcase.labels.versionPlaceholder}
              onChange={() => {}}
            />
          </div>
        </section>

        {/* 6. Interruptores y deslizadores */}
        <section className="flex flex-col gap-4 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.controls}
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <GlassSurface variant="subtle" className="flex flex-col gap-4 p-5">
              <Switch
                checked={switchOn}
                onChange={setSwitchOn}
                label={messages.showcase.labels.switchRotation}
                description={messages.showcase.labels.switchRotationHint}
              />
              <Switch
                checked={switchOff}
                onChange={setSwitchOff}
                loading
                label={messages.showcase.labels.loadingState}
              />
              <Switch
                checked={false}
                onChange={() => {}}
                error={messages.showcase.labels.switchError}
                label={messages.showcase.labels.errorState}
              />
              <Switch
                checked={true}
                onChange={() => {}}
                disabled
                label={messages.showcase.labels.disabledState}
              />
            </GlassSurface>

            <GlassSurface variant="subtle" className="flex flex-col gap-5 p-5">
              <Slider
                value={blurSample}
                min={8}
                max={36}
                label={messages.showcase.labels.sliderBlur}
                formatValue={(val) => `${val} px`}
                onChange={setBlurSample}
              />
              <Slider
                value={memoryGb}
                min={2}
                max={16}
                label={messages.showcase.labels.sliderMemory}
                formatValue={(val) => `${val} GB`}
                loading
                onChange={setMemoryGb}
              />
              <Slider
                value={12}
                min={2}
                max={16}
                label={messages.showcase.labels.errorState}
                formatValue={(val) => `${val} GB`}
                error={messages.showcase.labels.switchError}
                onChange={() => {}}
              />
            </GlassSurface>
          </div>
        </section>

        {/* 7. Progreso, tooltip y modal */}
        <section className="flex flex-col gap-5 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.feedback}
          </h2>
          <GlassSurface variant="subtle" className="flex flex-col gap-4 p-5">
            <ProgressBar
              value={61}
              label={messages.showcase.labels.progressInstalling}
            />
            <ProgressBar
              indeterminate
              label={messages.showcase.labels.progressIndeterminate}
              statusText={messages.common.loading}
            />
            <ProgressBar
              value={100}
              tone="success"
              label={messages.showcase.labels.progressDone}
            />
            <ProgressBar
              value={38}
              tone="error"
              label={messages.showcase.labels.progressError}
            />
          </GlassSurface>

          <div className="flex flex-wrap items-center gap-3">
            <Tooltip content={messages.showcase.labels.tooltipSample} placement="top">
              <Button variant="secondary" size="sm">
                {messages.showcase.labels.tooltipTop}
              </Button>
            </Tooltip>
            <Tooltip content={messages.showcase.labels.tooltipSample} placement="right">
              <Button variant="secondary" size="sm">
                {messages.showcase.labels.tooltipRight}
              </Button>
            </Tooltip>
            <Tooltip content={messages.showcase.labels.tooltipSample} placement="bottom">
              <Button variant="secondary" size="sm">
                {messages.showcase.labels.tooltipBottom}
              </Button>
            </Tooltip>
            <Tooltip content={messages.showcase.labels.tooltipSample} placement="left">
              <Button variant="secondary" size="sm">
                {messages.showcase.labels.tooltipLeft}
              </Button>
            </Tooltip>

            <div className="ml-auto">
              <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                {messages.showcase.labels.openModal}
              </Button>
            </div>
          </div>
        </section>

        {/* 8. Tipografía */}
        <section className="flex flex-col gap-3 border-t border-[var(--divider-color)] pt-7">
          <h2 className="font-display text-[15px] font-medium text-[var(--text-primary)]">
            {messages.showcase.sections.typography}
          </h2>
          <p className="font-display text-[28px] leading-[1.12] font-medium tracking-[-0.025em] text-[var(--text-primary)]">
            {messages.showcase.labels.typeDisplay}
          </p>
          <p className="text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
            {messages.showcase.labels.typeBody}
          </p>
          <p className="text-[12px] tracking-[0.02em] text-[var(--text-muted)]">
            {messages.showcase.labels.typeCaption}
          </p>
        </section>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={messages.showcase.labels.modalTitle}
        description={messages.showcase.labels.modalDescription}
        closeLabel={messages.common.close}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              {messages.common.cancel}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>
              {messages.common.confirm}
            </Button>
          </>
        }
      >
        <p>{messages.showcase.labels.modalBody}</p>
      </Modal>
    </div>
  );
}