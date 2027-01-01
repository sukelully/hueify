import { alertGuestAccessFailure, alertTokenExpiry } from '@/lib/alerts';
import { GuestAccessError, getGuestAccessToken, getTokenExpiry } from '@/lib/guestAccess';

const WARNING_DAYS = [7, 1];

// Daily check, scheduled in vercel.json, that the Hueify Spotify account still works
export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
        return new Response('Unauthorized', { status: 401 });
    }

    try {
        await getGuestAccessToken();
    } catch (error) {
        if (!(error instanceof GuestAccessError)) throw error;
        console.error(error.message);
        const alerted = await alertGuestAccessFailure(error);
        return Response.json({ status: 'down', alerted }, { status: 500 });
    }

    const expiry = getTokenExpiry(process.env.SPOTIFY_REFRESH_TOKEN_ISSUED_AT);
    if (!expiry) {
        console.error('SPOTIFY_REFRESH_TOKEN_ISSUED_AT must be a date like 2027-01-31.');
        return Response.json({ status: 'unknown expiry' }, { status: 500 });
    }

    if (!WARNING_DAYS.includes(expiry.daysLeft)) return Response.json({ status: 'ok', ...expiry });

    const alerted = await alertTokenExpiry(expiry.expiresOn, expiry.daysLeft);
    return Response.json(
        { status: 'expiring', alerted, ...expiry },
        { status: alerted ? 200 : 500 }
    );
}
