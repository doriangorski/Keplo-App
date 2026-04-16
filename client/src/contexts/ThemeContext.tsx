import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";

type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  effectiveTheme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  forceDark: boolean;
  incrementForceDark: () => void;
  decrementForceDark: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = "keplo-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark") return stored;
    }
    return "dark";
  });
  const forceDarkCountRef = useRef(0);
  const [forceDarkCount, setForceDarkCount] = useState(0);

  const forceDark = forceDarkCount > 0;
  const effectiveTheme: Theme = forceDark ? "dark" : theme;

  const incrementForceDark = useCallback(() => {
    forceDarkCountRef.current += 1;
    setForceDarkCount(forceDarkCountRef.current);
  }, []);

  const decrementForceDark = useCallback(() => {
    forceDarkCountRef.current = Math.max(0, forceDarkCountRef.current - 1);
    setForceDarkCount(forceDarkCountRef.current);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (effectiveTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [effectiveTheme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, effectiveTheme, toggleTheme, setTheme, forceDark, incrementForceDark, decrementForceDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export function ForceDarkMode({ children }: { children: React.ReactNode }) {
  const { incrementForceDark, decrementForceDark } = useTheme();

  useEffect(() => {
    incrementForceDark();
    return () => {
      decrementForceDark();
    };
  }, [incrementForceDark, decrementForceDark]);

  return <>{children}</>;
}
