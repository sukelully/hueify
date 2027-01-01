import { describe, expect, test } from 'vitest';
import { describeRefreshFailure } from './guestAccess';

describe('describeRefreshFailure', () => {
    test('points at the refresh token for invalid_grant', () => {
        const body = '{"error":"invalid_grant","error_description":"Invalid refresh token"}';
        expect(describeRefreshFailure(400, body)).toContain('SPOTIFY_REFRESH_TOKEN');
    });

    test('points at the client credentials for invalid_client', () => {
        expect(describeRefreshFailure(400, '{"error":"invalid_client"}')).toContain(
            'SPOTIFY_CLIENT_ID'
        );
    });

    test('keeps the raw response for anything else', () => {
        const reason = describeRefreshFailure(503, 'upstream unavailable');
        expect(reason).toContain('503');
        expect(reason).toContain('upstream unavailable');
    });
});
