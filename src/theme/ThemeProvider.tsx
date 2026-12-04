import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
} from "react";
import { useColorScheme } from "nativewind";
import { lightTheme, ThemeColors } from "./colors";

type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { setColorScheme } = useColorScheme();
  const mode: ThemeMode = "light";
  const isDark = false;

  // Always force NativeWind to light mode
  useEffect(() => {
    setColorScheme("light");
  }, [setColorScheme]);

  const setMode = useCallback((_newMode: ThemeMode) => {
    setColorScheme("light");
  }, [setColorScheme]);

  const toggleTheme = useCallback(() => {
    setColorScheme("light");
  }, [setColorScheme]);

  const colors = lightTheme;

  return (
    <ThemeContext.Provider
      value={{ colors, isDark, mode, setMode, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
