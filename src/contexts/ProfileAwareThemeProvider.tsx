import React, { useCallback, useRef } from 'react';
import { ThemeProvider } from '@med-effects/ui';
import { useProfile } from '@/hooks/useProfile';

export function ProfileAwareThemeProvider({ children }: { children: React.ReactNode }) {
    const { profile, updateProfile } = useProfile();

    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleSave = useCallback((theme: string, intensity: number, textSize: number) => {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
            updateProfile.mutate({
                themePreference: theme,
                themeIntensity: intensity.toString(),
                themeTextSize: textSize.toString(),
            });
        }, 800);
    }, [updateProfile]);

    return (
        <ThemeProvider
            initialTheme={profile?.themePreference as any}
            initialIntensity={profile?.themeIntensity ? parseFloat(profile.themeIntensity) : undefined}
            initialTextSize={profile?.themeTextSize ? parseFloat(profile.themeTextSize) : undefined}
            onSave={handleSave}
        >
            {children}
        </ThemeProvider>
    );
}
