import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

type ThemeToggleProps = {
    className?: string;
};

export function ThemeToggle({ className }: ThemeToggleProps) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const isDark = mounted && resolvedAppearance === 'dark';

    const handleToggle = (): void => {
        updateAppearance(isDark ? 'light' : 'dark');
    };

    return (
        <button
            type="button"
            onClick={handleToggle}
            aria-label={
                isDark ? 'Switch to light theme' : 'Switch to dark theme'
            }
            title={isDark ? 'Light mode' : 'Dark mode'}
            className={cn(
                'inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-[transform,color,background-color,border-color] duration-[160ms] ease-[var(--ease-out)] hover:border-primary/35 hover:text-foreground active:scale-[0.95]',
                className,
            )}
        >
            {isDark ? (
                <Sun className="size-4" aria-hidden="true" />
            ) : (
                <Moon className="size-4" aria-hidden="true" />
            )}
        </button>
    );
}
