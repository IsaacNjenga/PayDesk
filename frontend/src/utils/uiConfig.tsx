import { theme, type ThemeConfig } from "antd";
import type { ThemeMode } from "../contexts/userContext";

const brand = {
  primary: "#12a66a",
  primaryDark: "#087f50",
  accent: "#8ce1b5",
};

const themeModes = {
  light: {
    appBg: "#f5f8f6",
    surface: "#ffffff",
    surfaceMuted: "#f3f7f4",
    text: "#14231b",
    textMuted: "#718078",
    border: "#e7ede9",
    sidebarBg: "#103b2c",
    contentBg: "#f5f8f6",
  },
  dark: {
    appBg: "#0d1712",
    surface: "#14221a",
    surfaceMuted: "#1a2c22",
    text: "#eff8f2",
    textMuted: "#a1b3a7",
    border: "#29392f",
    sidebarBg: "#0a2118",
    contentBg: "#0d1712",
  },
} satisfies Record<
  ThemeMode,
  {
    appBg: string;
    surface: string;
    surfaceMuted: string;
    text: string;
    textMuted: string;
    border: string;
    sidebarBg: string;
    contentBg: string;
  }
>;

export const getTheme = (mode: ThemeMode) => themeModes[mode];

export const getAntdTheme = (mode: ThemeMode): ThemeConfig => {
  const selectedTheme = getTheme(mode);

  return {
    algorithm:
      mode === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: brand.primary,
      colorSuccess: "#138a5b",
      colorWarning: "#d89423",
      colorError: "#d94c4c",
      colorBgBase: selectedTheme.appBg,
      colorBgContainer: selectedTheme.surface,
      colorText: selectedTheme.text,
      colorTextSecondary: selectedTheme.textMuted,
      colorBorder: selectedTheme.border,
      borderRadius: 6,
      fontSize: 15,
      fontFamily: '"Inter", "Segoe UI", sans-serif',
    },
    components: {
      Layout: {
        bodyBg: selectedTheme.contentBg,
        siderBg: selectedTheme.sidebarBg,
      },
      Menu: {
        darkItemBg: selectedTheme.sidebarBg,
        darkItemSelectedBg: "rgba(140, 225, 181, 0.14)",
        darkItemHoverBg: "rgba(140, 225, 181, 0.09)",
        darkItemColor: "rgba(255,255,255,0.72)",
        darkItemSelectedColor: brand.accent,
      },
      Button: {
        primaryShadow: "0 6px 16px rgba(18,166,106,0.2)",
      },
    },
  };
};

export const primary = brand.primary;
export const accentMid = "rgba(140, 225, 181, 0.28)";

export const globalStyles = `
  :root,
  [data-theme="light"] {
    --paydesk-bg: ${themeModes.light.appBg};
    --paydesk-surface: ${themeModes.light.surface};
    --paydesk-surface-muted: ${themeModes.light.surfaceMuted};
    --paydesk-text: ${themeModes.light.text};
    --paydesk-text-muted: ${themeModes.light.textMuted};
    --paydesk-border: ${themeModes.light.border};
    --paydesk-sidebar: ${themeModes.light.sidebarBg};
    --paydesk-content: ${themeModes.light.contentBg};
  }

  [data-theme="dark"] {
    --paydesk-bg: ${themeModes.dark.appBg};
    --paydesk-surface: ${themeModes.dark.surface};
    --paydesk-surface-muted: ${themeModes.dark.surfaceMuted};
    --paydesk-text: ${themeModes.dark.text};
    --paydesk-text-muted: ${themeModes.dark.textMuted};
    --paydesk-border: ${themeModes.dark.border};
    --paydesk-sidebar: ${themeModes.dark.sidebarBg};
    --paydesk-content: ${themeModes.dark.contentBg};
  }

  [data-theme] {
    min-height: 100vh;
    color: var(--paydesk-text);
    color-scheme: light;
  }

  [data-theme="dark"] { color-scheme: dark; }

  [data-theme] .ant-layout,
  [data-theme] .ant-layout-content { background: var(--paydesk-content); }

  [data-theme] .ant-card,
  [data-theme] .ant-input,
  [data-theme] .ant-input-affix-wrapper,
  [data-theme] .ant-select-selector,
  [data-theme] .ant-modal-content {
    background: var(--paydesk-surface);
    border-color: var(--paydesk-border);
  }

  [data-theme] .ant-card {
    border-radius: 6px;
  }

  [data-theme] .ant-input::placeholder,
  [data-theme] .ant-input-password-icon { color: var(--paydesk-text-muted); }

  [data-theme] .ant-form-item-label > label { color: var(--paydesk-text); }
`;
