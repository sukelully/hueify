import { Resend } from 'resend';
import type { GuestAccessError } from '@/lib/guestAccess';

const ALERT_FROM = 'Hueify <onboarding@resend.dev>';
const ALERT_TO = 'luke@sukelully.dev';

const RENEWAL_STEPS =
    'To renew it, sign in to Hueify as the dummy account, copy its refreshToken from the account table, decrypt it with scripts/decrypt-spotify-token.mjs, then update SPOTIFY_REFRESH_TOKEN and SPOTIFY_REFRESH_TOKEN_ISSUED_AT in Vercel and redeploy.';

// Resend drops repeats of the same key for 24 hours, which limits each alert to one a day.
// Returns whether the alert was accepted, and never throws.
async function sendAlert(key: string, subject: string, text: string): Promise<boolean> {
    if (!process.env.RESEND_API_KEY) {
        console.warn(`RESEND_API_KEY is not set, so this alert wasn't emailed: ${subject}`);
        return false;
    }

    try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const { error } = await resend.emails.send(
            { from: ALERT_FROM, to: ALERT_TO, subject, text },
            { idempotencyKey: key }
        );
        // The same alert already went out today with different details
        if (!error || error.name === 'invalid_idempotent_request') return true;
        console.error('Failed to email alert:', error.message);
    } catch (error) {
        console.error('Failed to email alert:', error);
    }
    return false;
}

export function alertGuestAccessFailure(error: GuestAccessError): Promise<boolean> {
    return sendAlert(
        'hueify-guest-access-down',
        'Hueify: public playlist links are down',
        `${error.message}\n\n${RENEWAL_STEPS}`
    );
}

export function alertTokenExpiry(expiresOn: string, daysLeft: number): Promise<boolean> {
    return sendAlert(
        `hueify-token-expiry-${expiresOn}-${daysLeft}`,
        `Hueify: Spotify token expires in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`,
        `The Spotify refresh token behind public playlist links expires on ${expiresOn}. Links will stop working for visitors who aren't signed in.\n\n${RENEWAL_STEPS}`
    );
}
