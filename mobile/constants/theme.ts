// Colors mirror client/public/study-theme.css.
export const studyThemes = [
  {
    "id": "violet",
    "mode": "light",
    "label": "لون اللافندر",
    "colors": {
      "primary": "#592bc4",
      "primaryForeground": "#ffffff",
      "primarySoft": "#efe6ff",
      "background": "#f7f4ff",
      "surface": "#ffffff",
      "foreground": "#211736",
      "muted": "#665779",
      "border": "#dcd1ed",
      "success": "#15803d",
      "warning": "#b45309",
      "error": "#be123c"
    }
  },
  {
    "id": "mint",
    "mode": "light",
    "label": "نعناع",
    "colors": {
      "primary": "#12654f",
      "primaryForeground": "#ffffff",
      "primarySoft": "#d9f5e7",
      "background": "#effbf5",
      "surface": "#ffffff",
      "foreground": "#102b25",
      "muted": "#49665c",
      "border": "#c8e0d4",
      "success": "#15803d",
      "warning": "#b45309",
      "error": "#be123c"
    }
  },
  {
    "id": "peach",
    "mode": "light",
    "label": "غروب",
    "colors": {
      "primary": "#a03445",
      "primaryForeground": "#ffffff",
      "primarySoft": "#ffe5dc",
      "background": "#fff6ef",
      "surface": "#fffdfa",
      "foreground": "#371f25",
      "muted": "#76555b",
      "border": "#edd4c9",
      "success": "#15803d",
      "warning": "#b45309",
      "error": "#be123c"
    }
  },
  {
    "id": "midnight",
    "mode": "dark",
    "label": "ليل نيون",
    "colors": {
      "primary": "#c7b5ff",
      "primaryForeground": "#261447",
      "primarySoft": "#2e2851",
      "background": "#101129",
      "surface": "#1b1d3b",
      "foreground": "#f1efff",
      "muted": "#bdb9db",
      "border": "#3b3c65",
      "success": "#86efac",
      "warning": "#fcd34d",
      "error": "#fda4af"
    }
  },
  {
    "id": "graphite",
    "mode": "dark",
    "label": "جرافيت",
    "colors": {
      "primary": "#b9f36c",
      "primaryForeground": "#1e320c",
      "primarySoft": "#293b26",
      "background": "#101716",
      "surface": "#182220",
      "foreground": "#f1fbf0",
      "muted": "#b6c9bd",
      "border": "#364841",
      "success": "#86efac",
      "warning": "#fcd34d",
      "error": "#fda4af"
    }
  }
] as const;
export type ThemeId = typeof studyThemes[number]["id"];
export type ThemeColors = { [K in keyof typeof studyThemes[0]["colors"]]: string };
export const defaultTheme = studyThemes[0];
export function resolveTheme(id: unknown) { return studyThemes.find(theme => theme.id === id) ?? defaultTheme; }
