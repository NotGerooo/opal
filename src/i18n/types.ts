export type Locale = "es" | "en";

export interface Messages {
  appName: string;
  window: {
    minimize: string;
    maximize: string;
    restore: string;
    close: string;
  };
  splash: {
    loading: string;
  };
  nav: {
    play: string;
    account: string;
    settings: string;
    designSystem: string;
  };
  legal: {
    disclaimer: string;
  };
  common: {
    loading: string;
    error: string;
    disabled: string;
    search: string;
    noResults: string;
    close: string;
    cancel: string;
    confirm: string;
    auto: string;
  };
  loaders: {
    vanilla: string;
    fabric: string;
    forge: string;
    neoforge: string;
    quilt: string;
  };
  themes: {
    system: string;
    dark: string;
    light: string;
  };
  languages: {
    auto: string;
    es: string;
    en: string;
  };
  backdrops: {
    panorama: string;
    solid: string;
  };
  panoramas: {
    horizonSlate: string;
    horizonObsidian: string;
    horizonLimestone: string;
  };
  play: {
    eyebrow: string;
    title: string;
    description: string;
    openSettings: string;
    openShowcase: string;
  };
  account: {
    eyebrow: string;
    title: string;
    description: string;
    emptyState: string;
  };
  settings: {
    eyebrow: string;
    title: string;
    description: string;
    themeLabel: string;
    themeHint: string;
    languageLabel: string;
    languageHint: string;
    backdropLabel: string;
    backdropHint: string;
    panoramaLabel: string;
    panoramaHint: string;
    panoramaAuto: string;
    rotationLabel: string;
    rotationHint: string;
    blurLabel: string;
    blurHint: string;
    dataPathLabel: string;
    saved: string;
    saveError: string;
    loadError: string;
  };
  showcase: {
    eyebrow: string;
    title: string;
    subtitle: string;
    devBadge: string;
    sections: {
      refraction: string;
      palette: string;
      surfaces: string;
      buttons: string;
      inputs: string;
      dropdowns: string;
      controls: string;
      feedback: string;
      typography: string;
    };
    labels: {
      refractionOn: string;
      refractionOff: string;
      refractionHint: string;
      lensPill: string;
      subtle: string;
      default: string;
      elevated: string;
      errorState: string;
      disabledState: string;
      loadingState: string;
      primary: string;
      secondary: string;
      ghost: string;
      danger: string;
      iconButtons: string;
      playerName: string;
      playerNamePlaceholder: string;
      playerNameHint: string;
      playerNameError: string;
      loaderSelect: string;
      loaderPlaceholder: string;
      versionSelect: string;
      versionPlaceholder: string;
      switchRotation: string;
      switchRotationHint: string;
      switchError: string;
      sliderBlur: string;
      sliderMemory: string;
      progressInstalling: string;
      progressDeterminate: string;
      progressIndeterminate: string;
      progressDone: string;
      progressError: string;
      openModal: string;
      modalTitle: string;
      modalDescription: string;
      modalBody: string;
      tooltipTop: string;
      tooltipRight: string;
      tooltipBottom: string;
      tooltipLeft: string;
      tooltipSample: string;
      typeDisplay: string;
      typeBody: string;
      typeCaption: string;
      themeDark: string;
      themeLight: string;
    };
    versionOptions: {
      release: string;
      snapshot: string;
      old: string;
    };
  };
}