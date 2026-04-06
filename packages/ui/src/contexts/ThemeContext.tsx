import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

type Theme = 'violet' | 'green' | 'blue' | 'orange' | 'red' | 'rose' | 'slate';

interface ThemeContextType {
    theme: Theme;
    intensity: number;
    textSize: number;
    setTheme: (theme: Theme) => void;
    setIntensity: (intensity: number) => void;
    setTextSize: (size: number) => void;
    resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
    children: React.ReactNode;
    initialTheme?: Theme;
    initialIntensity?: number;
    initialTextSize?: number;
    onSave?: (theme: Theme, intensity: number, textSize: number) => void;
}

export function ThemeProvider({ children, initialTheme, initialIntensity, initialTextSize, onSave }: ThemeProviderProps) {
    const [theme, setTheme] = useState<Theme>(() => {
        if (initialTheme) return initialTheme;
        if (typeof window !== 'undefined') {
            return (localStorage.getItem('app-theme') as Theme) || 'blue';
        }
        return 'blue';
    });

    const [intensity, setIntensity] = useState<number>(() => {
        if (initialIntensity !== undefined) return initialIntensity;
        if (typeof window !== 'undefined') {
            return parseFloat(localStorage.getItem('app-intensity') || '3');
        }
        return 3;
    });

    const [textSize, setTextSize] = useState<number>(() => {
        if (initialTextSize !== undefined) return initialTextSize;
        if (typeof window !== 'undefined') {
            return parseFloat(localStorage.getItem('app-text-size') || '1');
        }
        return 1;
    });

    const isSyncing = useRef(false);

    useEffect(() => {
        if (initialTheme) {
            isSyncing.current = true;
            setTheme(initialTheme);
        }
    }, [initialTheme]);

    useEffect(() => {
        if (initialIntensity !== undefined) {
            isSyncing.current = true;
            setIntensity(initialIntensity);
        }
    }, [initialIntensity]);

    useEffect(() => {
        if (initialTextSize !== undefined) {
            isSyncing.current = true;
            setTextSize(initialTextSize);
        }
    }, [initialTextSize]);

    useEffect(() => {
        const root = window.document.documentElement;

        root.setAttribute('data-theme', theme);
        localStorage.setItem('app-theme', theme);

        root.style.setProperty('--saturation-factor', intensity.toString());
        root.style.setProperty('--intensity-norm', (intensity / 3).toString());
        root.style.setProperty('--text-scale', textSize.toString());

        localStorage.setItem('app-intensity', intensity.toString());
        localStorage.setItem('app-text-size', textSize.toString());

        if (!isSyncing.current) {
            onSave?.(theme, intensity, textSize);
        }
        isSyncing.current = false;
    }, [theme, intensity, textSize]);

    const resetTheme = () => {
        isSyncing.current = false;
        setTheme('blue');
        setIntensity(3);
        setTextSize(1);
    };

    return (
        <ThemeContext.Provider value={{ theme, intensity, textSize, setTheme, setIntensity, setTextSize, resetTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
