/* eslint-disable react-refresh/only-export-components -- Context hooks live beside their provider. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";
type ThemePreference = ThemeMode | "system";
type UserContextValue = {
  mode: ThemeMode;
  modePreference: ThemePreference;
  setMode: (nextMode: ThemeMode) => void;
  useSystemMode: () => void;
};

const UserContext = createContext<UserContextValue | null>(null);
const MODE_STORAGE_KEY = "paydesk-theme-mode";

const getSystemMode = (): ThemeMode => {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

const getStoredMode = (): ThemeMode | null => {
  if (typeof window === "undefined") return null;
  const storedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
  return storedMode === "light" || storedMode === "dark" ? storedMode : null;
};

export function UserProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(
    () => getStoredMode() ?? getSystemMode(),
  );
  const [modePreference, setModePreference] = useState<ThemePreference>(
    () => getStoredMode() ?? "system",
  );

  useEffect(() => {
    if (typeof window === "undefined" || modePreference !== "system") return;
    const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSchemeChange = (event: MediaQueryListEvent) => {
      setModeState(event.matches ? "dark" : "light");
    };

    colorScheme.addEventListener("change", handleSchemeChange);
    return () => colorScheme.removeEventListener("change", handleSchemeChange);
  }, [modePreference]);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModePreference(nextMode);
    setModeState(nextMode);
    window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
  }, []);

  const useSystemMode = useCallback(() => {
    setModePreference("system");
    setModeState(getSystemMode());
    window.localStorage.removeItem(MODE_STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({ mode, modePreference, setMode, useSystemMode }),
    [mode, modePreference, setMode, useSystemMode],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within UserProvider");
  return context;
}
