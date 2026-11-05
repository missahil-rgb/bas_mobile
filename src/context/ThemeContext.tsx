import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme as useNativeColorScheme } from 'react-native';
import { Colors, ThemeColors } from '../constants/theme';
import { storage } from '../utils/storage';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeColors;
  isDark: boolean;
  colorScheme: 'light' | 'dark';
  themePreference: ThemeMode;
  setThemePreference: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useNativeColorScheme();
  const [themePreference, setThemePreferenceState] = useState<ThemeMode>('system');

  useEffect(() => {
    const loadSavedPreference = async () => {
      const saved = await storage.getThemePreference();
      if (saved === 'system' || saved === 'light' || saved === 'dark') {
        setThemePreferenceState(saved);
      }
    };
    loadSavedPreference();
  }, []);

  const resolvedScheme: 'light' | 'dark' =
    themePreference === 'system'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  const isDark = resolvedScheme === 'dark';
  const theme = isDark ? Colors.dark : Colors.light;

  const setThemePreference = async (mode: ThemeMode) => {
    setThemePreferenceState(mode);
    await storage.setThemePreference(mode);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        colorScheme: resolvedScheme,
        themePreference,
        setThemePreference,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
