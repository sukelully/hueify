// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { GET } from './route';

const send = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
    Resend: class {
        emails = { send };
    },
}));

const run = (secret = 'test-secret') =>
    GET(new Request('http://localhost/', { headers: { authorization: `Bearer ${secret}` } }));
const spotifyReplies = (status: number, body: object) =>
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status })));

beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockReset().mockResolvedValue({ data: { id: '1' }, error: null });
    vi.stubEnv('CRON_SECRET', 'test-secret');
    vi.stubEnv('RESEND_API_KEY', 'test-key');
    vi.stubEnv('SPOTIFY_REFRESH_TOKEN', 'test-token');
    vi.stubEnv('SPOTIFY_REFRESH_TOKEN_ISSUED_AT', '2027-01-01');
    spotifyReplies(200, { access_token: 'token' });
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

test('rejects requests without the secret', async () => {
    expect((await run('wrong')).status).toBe(401);
    vi.stubEnv('CRON_SECRET', '');
    expect((await run('')).status).toBe(401);
    expect(send).not.toHaveBeenCalled();
});

test.each([
    ['2027-06-22', 0],
    ['2027-06-23', 1],
    ['2027-06-24', 0],
    ['2027-06-29', 1],
])('on %s sends %i expiry warnings', async (date, count) => {
    vi.setSystemTime(`${date}T08:10:00Z`);
    expect((await run()).status).toBe(200);
    expect(send).toHaveBeenCalledTimes(count);
    if (count) expect(send.mock.calls[0][0].text).toContain('2027-06-30');
});

test('emails when Spotify rejects the token', async () => {
    spotifyReplies(400, { error: 'invalid_grant' });
    expect((await run()).status).toBe(500);
    expect(send.mock.calls[0][0].subject).toContain('down');
});

test('fails visibly when the sign-in date is missing', async () => {
    vi.stubEnv('SPOTIFY_REFRESH_TOKEN_ISSUED_AT', '');
    expect((await run()).status).toBe(500);
    expect(send).not.toHaveBeenCalled();
});

test('reports an alert Resend refused', async () => {
    vi.setSystemTime('2027-06-23T08:10:00Z');
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'no' } });
    expect((await run()).status).toBe(500);
});
