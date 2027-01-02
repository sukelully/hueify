const THEME_KEY = 'hueify-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

// Runs in <head> before the page is drawn, so a saved theme never flashes the other one first.
// data-theme is only set when the visitor's choice differs from their device; see globals.css.
export const themeScript = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export function isDarkMode(): boolean {
    const chosen = document.documentElement.dataset.theme;
    return chosen ? chosen === 'dark' : window.matchMedia(DARK_QUERY).matches;
}

export function subscribeToTheme(onChange: () => void): () => void {
    const matcher = window.matchMedia(DARK_QUERY);
    const observer = new MutationObserver(onChange);
    matcher.addEventListener('change', onChange);
    observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });

    return () => {
        matcher.removeEventListener('change', onChange);
        observer.disconnect();
    };
}

export function toggleTheme() {
    const theme = isDarkMode() ? 'light' : 'dark';
    const deviceTheme = window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
    const root = document.documentElement;

    // Going back to the device's own theme clears the choice, so the site follows the device again
    if (theme === deviceTheme) delete root.dataset.theme;
    else root.dataset.theme = theme;

    try {
        if (theme === deviceTheme) localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, theme);
    } catch {
        // Storage can be blocked by browser settings. The choice then lasts until the next load.
    }
}
