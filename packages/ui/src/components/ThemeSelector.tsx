import React from "react";
import { useTheme } from "../contexts/ThemeContext";
import { cn } from "../lib/utils";
import { RotateCcw } from "lucide-react";

export function ThemeSelector() {
    const { theme, setTheme, intensity, setIntensity, textSize, setTextSize, resetTheme } = useTheme();

    const themes = [
        { name: 'violet', color: 'bg-violet-500' },
        { name: 'green', color: 'bg-green-500' },
        { name: 'blue', color: 'bg-blue-500' },
        { name: 'orange', color: 'bg-orange-500' },
        { name: 'red', color: 'bg-red-500' },
        { name: 'slate', color: 'bg-slate-500' },
    ];

    return (
        <div className="p-4 space-y-6 bg-card border rounded-xl shadow-sm">
            <div className="space-y-3">
                <label className="text-sm font-medium text-muted-foreground">Theme Color</label>
                <div className="flex flex-wrap gap-2">
                    {themes.map((t) => (
                        <button
                            key={t.name}
                            onClick={() => setTheme(t.name as any)}
                            className={cn(
                                "w-8 h-8 rounded-full transition-all border-2",
                                t.color,
                                theme === t.name ? "border-primary ring-2 ring-primary/30 scale-110" : "border-transparent opacity-80 hover:opacity-100 hover:scale-105"
                            )}
                            title={t.name}
                        />
                    ))}
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-muted-foreground">Intensity</label>
                    <span className="text-xs text-muted-foreground/70">{Math.round((intensity / 3) * 100)}%</span>
                </div>
                <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.01"
                    value={intensity}
                    onChange={(e) => setIntensity(parseFloat(e.target.value))}
                    className="w-full accent-primary h-2 bg-secondary rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground/50">
                    <span>Low</span>
                    <span>High</span>
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-muted-foreground">Text Size</label>
                    <span className="text-xs text-muted-foreground/70">{Math.round(((textSize - 0.75) / 0.5) * 100)}%</span>
                </div>
                <input
                    type="range"
                    min="0.75"
                    max="1.25"
                    step="0.01"
                    value={textSize}
                    onChange={(e) => setTextSize(parseFloat(e.target.value))}
                    className="w-full accent-primary h-2 bg-secondary rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground/50">
                    <span>Compact</span>
                    <span>Comfortable</span>
                </div>
            </div>

            <button
                className="w-full mt-2 px-3 py-2 text-sm border border-dashed rounded-md text-muted-foreground hover:text-foreground hover:border-solid hover:bg-secondary/50 transition-all flex items-center justify-center"
                onClick={resetTheme}
            >
                <RotateCcw className="mr-2 h-3 w-3" />
                Reset to Defaults
            </button>
        </div>
    );
}
