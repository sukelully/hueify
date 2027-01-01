import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { DAY_GREETINGS, getGreeting, GREETINGS } from './greeting';

const wednesday = new Date(2027, 0, 6);
const thursday = new Date(2027, 0, 7);
const friday = new Date(2027, 0, 8);

// Recent Node versions define their own localStorage, which shadows jsdom's
function fakeStorage() {
    const items = new Map<string, string>();
    return {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => void items.set(key, value),
    };
}

const startNewSession = () => vi.stubGlobal('sessionStorage', fakeStorage());

describe('getGreeting', () => {
    beforeEach(() => {
        startNewSession();
        vi.stubGlobal('localStorage', fakeStorage());
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    test('uses a greeting from the list with the name filled in', () => {
        const options = GREETINGS.map((g) => g.replace('{name}', 'Sam'));
        expect(options).toContain(getGreeting('Sam', thursday));
    });

    test('stays the same within a session', () => {
        const first = getGreeting('Sam', thursday);
        for (let i = 0; i < 20; i++) expect(getGreeting('Sam', thursday)).toBe(first);
    });

    test('changes with every new session', () => {
        let previous = getGreeting('Sam', thursday);
        for (let i = 0; i < 50; i++) {
            startNewSession();
            const next = getGreeting('Sam', thursday);
            expect(next).not.toBe(previous);
            previous = next;
        }
    });

    test.each([
        ['Wednesday', wednesday, DAY_GREETINGS[3]],
        ['Friday', friday, DAY_GREETINGS[5]],
    ])('can be the %s greeting on that day only', (_day, date, greeting) => {
        vi.spyOn(Math, 'random').mockReturnValue(0.999);
        expect(getGreeting('Sam', date)).toBe(greeting);

        // Same session, different day
        expect(getGreeting('Sam', thursday)).not.toBe(greeting);
    });

    test('fills in the name only where the greeting asks for it', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        expect(getGreeting('Sam', thursday)).toBe('Yooooo');

        startNewSession();
        vi.spyOn(Math, 'random').mockReturnValue(0.999);
        expect(getGreeting('Sam', thursday)).toBe('Sam...');
    });

    test('still greets when storage is blocked', () => {
        vi.stubGlobal('sessionStorage', undefined);
        expect(getGreeting('Sam', thursday)).not.toBe('');
    });
});
