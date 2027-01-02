import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Home from '../app/page';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
    push.mockReset();
    vi.stubGlobal('alert', vi.fn());
});
afterEach(cleanup);

const submit = (link: string) => {
    render(<Home />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: link } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
};

test.each([
    'https://open.spotify.com/playlist/37i9dQZF1DX',
    'https://open.spotify.com/playlist/37i9dQZF1DX?si=abc123',
    'https://open.spotify.com/intl-de/playlist/37i9dQZF1DX',
])('opens %s', (link) => {
    submit(link);
    expect(push).toHaveBeenCalledWith('/playlist/37i9dQZF1DX');
});

test.each(['', 'hello', 'https://open.spotify.com/album/37i9dQZF1DX'])('rejects "%s"', (link) => {
    submit(link);
    expect(push).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledOnce();
});
