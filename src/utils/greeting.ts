export const GREETINGS = [
    'Yooooo',
    'Hiya',
    'Howdy',
    'Asuh dude',
    "Esketit (Let's get it)!",
    'Hello, {name}.',
    '{name}...',
];

// Join the list on their day of the week, keyed by Date.getDay()
export const DAY_GREETINGS: Record<number, string> = {
    3: "It's Wednesday, my dudes",
    5: 'TGIF, am I right?',
};

const SESSION_KEY = 'hueify-greeting';
const LAST_KEY = 'hueify-last-greeting';

// Keeps one pick per browser tab session, and never repeats the previous session's pick
function getSessionGreeting(greetings: string[]): string {
    try {
        const current = sessionStorage.getItem(SESSION_KEY);
        if (current && greetings.includes(current)) return current;

        const last = localStorage.getItem(LAST_KEY);
        const greeting = pickRandom(greetings.filter((g) => g !== last));
        sessionStorage.setItem(SESSION_KEY, greeting);
        localStorage.setItem(LAST_KEY, greeting);
        return greeting;
    } catch {
        // Storage can be blocked by browser settings
        return pickRandom(greetings);
    }
}

function pickRandom(greetings: string[]): string {
    return greetings[Math.floor(Math.random() * greetings.length)];
}

// Browser only: relies on web storage and the user's local day of the week
export function getGreeting(name: string, now = new Date()): string {
    const dayGreeting = DAY_GREETINGS[now.getDay()];
    const greetings = dayGreeting ? [...GREETINGS, dayGreeting] : GREETINGS;
    return getSessionGreeting(greetings).replace('{name}', () => name);
}
