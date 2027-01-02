'use client';

import { useDarkMode } from '@/hooks/useDarkMode';
import { toggleTheme } from '@/utils/theme';

const iconProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
} as const;

export default function ThemeToggle() {
    const label = useDarkMode() ? 'Switch to light mode' : 'Switch to dark mode';

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={label}
            title={label}
            className="text-secondary-text hover:text-foreground hover:bg-white-active active:bg-white-active cursor-pointer rounded-full p-2 duration-300"
        >
            {/* Both icons are rendered and CSS picks one, so the right one shows before React loads */}
            <svg {...iconProps} className="hidden h-5 w-5 dark:block">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </svg>
            <svg {...iconProps} className="h-5 w-5 dark:hidden">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
        </button>
    );
}
