export type Locale = "es" | "en";

export interface Messages {
  appName: string;
  window: { minimize: string; maximize: string; restore: string; close: string };
  splash: { loading: string };
  nav: { play: string; account: string; settings: string; designSystem: string };
  legal: { disclaimer: string };
  common: {
    loading: string; error: string; disabled: string; search: string; noResults: string;
    close: string; cancel: string; confirm: string; retry: string; auto: string;
    back: string; reset: string; change: string; delete: string;
  };
  loaders: { vanilla: string; fabric: string; forge: string; neoforge: string; quilt: string };
  themes: { system: string; dark: string; light: string };
  languages: { auto: string; es: string; en: string };
  backdrops: { panorama: string; solid: string };
  panoramas: { horizonSlate: string; horizonObsidian: string; horizonLimestone: string };
  welcome: {
    skipHint: string; nameTitle: string; nameSubtitle: string; namePlaceholder: string;
    nameHint: string; nameInvalid: string; nameDuplicate: string; offlineButton: string;
    microsoftButton: string; microsoftSoon: string; skinTitle: string; skinSubtitle: string;
    skinDrop: string; skinPick: string; skinChange: string; skinInvalidType: string;
    skinInvalidSize: string; skinSaveError: string; skipSkin: string; continueWithSkin: string;
    defaultSkinLabel: string; steve: string; alex: string;
  };
  accounts: {
    switchLabel: string; createNew: string; createTitle: string; createDescription: string;
    offline: string; microsoft: string; active: string; useAccount: string; skinLabel: string;
    uuidLabel: string; changeSkin: string; skinUpdated: string; defaultSkinNote: string;
    customSkinNote: string; deleteTitle: string; deleteDescription: string;
    deleteConfirm: string; deleteError: string; versionPrefix: string;
  };
  play: {
    actionPlay: string; actionInstall: string; actionPlaying: string;
    versionPlaceholder: string; versionSearchPlaceholder: string; loaderLabel: string;
    filterSnapshots: string; filterOld: string; typeRelease: string; typeSnapshot: string;
    typeOld: string; installedLabel: string; refreshing: string; manifestError: string;
    progressManifest: string; progressJava: string; progressJavaDownload: string;
    progressJavaExtract: string; progressLibraries: string; progressNatives: string;
    progressAssets: string; progressFinalize: string; progressLaunching: string;
    progressError: string; loaderPending: string; noAccount: string;
    errOffline: string; errDiskFull: string; errHash: string;
    errJavaManual: string; errCrashed: string;
  };
  account: { eyebrow: string; title: string; description: string; emptyState: string };
  settings: {
    eyebrow: string; title: string; description: string;
    sections: { game: string; display: string; appearance: string };
    ramLabel: string; ramHint: string; javaLabel: string; javaHint: string;
    javaAuto: string; javaManual: string; javaPickTitle: string; javaPlaceholder: string;
    gameDirLabel: string; gameDirHint: string; gameDirPickTitle: string;
    resolutionLabel: string; resolutionHint: string; widthPlaceholder: string; heightPlaceholder: string;
    fullscreenLabel: string; fullscreenHint: string; closeOnLaunchLabel: string; closeOnLaunchHint: string;
    themeLabel: string; themeHint: string; languageLabel: string; languageHint: string;
    backdropLabel: string; backdropHint: string; panoramaLabel: string; panoramaHint: string;
    panoramaAuto: string; rotationLabel: string; rotationHint: string; blurLabel: string; blurHint: string;
    saved: string; saveError: string; loadError: string; pickerError: string;
  };
  showcase: {
    eyebrow: string; title: string; subtitle: string; devBadge: string;
    sections: {
      palette: string; surfaces: string; buttons: string; inputs: string;
      dropdowns: string; controls: string; feedback: string; typography: string;
    };
    labels: {
      subtle: string; default: string; elevated: string; errorState: string;
      disabledState: string; loadingState: string; primary: string; secondary: string;
      ghost: string; danger: string; iconButtons: string; playerName: string;
      playerNamePlaceholder: string; playerNameHint: string; playerNameError: string;
      loaderSelect: string; loaderPlaceholder: string; versionSelect: string;
      versionPlaceholder: string; switchRotation: string; switchRotationHint: string;
      switchError: string; sliderBlur: string; sliderMemory: string;
      progressInstalling: string; progressDeterminate: string; progressIndeterminate: string;
      progressDone: string; progressError: string; openModal: string; modalTitle: string;
      modalDescription: string; modalBody: string; tooltipTop: string; tooltipRight: string;
      tooltipBottom: string; tooltipLeft: string; tooltipSample: string;
      typeDisplay: string; typeBody: string; typeCaption: string; themeDark: string; themeLight: string;
    };
    versionOptions: { release: string; snapshot: string; old: string };
  };
}