import { useSyncExternalStore } from 'react';
import { isDarkMode, subscribeToTheme } from '@/utils/theme';

export function useDarkMode(): boolean {
    return useSyncExternalStore(subscribeToTheme, isDarkMode, () => false);
}
