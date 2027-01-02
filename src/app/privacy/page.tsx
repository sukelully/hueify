import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactLink, LegalPage, LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Privacy Policy | Hueify' };

// Keep this in step with the code: the Prisma schema, auth.ts, actions.ts, alerts.ts, greeting.ts,
// theme.ts and the analytics script in layout.tsx
export default function PrivacyPage() {
    return (
        <LegalPage title="Privacy Policy" updated="2 January 2027">
            <LegalSection title="Who is responsible for your data">
                <p>
                    Hueify is run by Luke Sullivan, who decides how your data is used and is
                    responsible for it. Spotify isn&apos;t responsible for how Hueify uses your
                    data. For any question or request about your data, email <ContactLink />.
                </p>
                <p>This policy covers everything Hueify collects and does with your data.</p>
            </LegalSection>

            <LegalSection title="If you sign in with Spotify">
                <p>When you sign in, Spotify sends Hueify the following, which it stores:</p>
                <ul>
                    <li>Your name, email address and the link to your profile picture.</li>
                    <li>Your Spotify user ID and the permissions you approved.</li>
                    <li>
                        Access tokens, which let Hueify read your playlists and create new ones.
                        They&apos;re encrypted before they&apos;re stored. Hueify never sees your
                        Spotify password.
                    </li>
                </ul>
                <p>Hueify also stores:</p>
                <ul>
                    <li>
                        A record of each sign-in, with its time, your IP address and your browser
                        type.
                    </li>
                    <li>
                        A record of each playlist you create with Hueify: its Spotify ID, the ID of
                        the playlist it was sorted from, and when you made it. This is how the
                        dashboard marks playlists made by Hueify.
                    </li>
                </ul>
                <p>
                    Your playlists and their tracks are loaded from Spotify when you need them and
                    aren&apos;t saved in Hueify&apos;s database. Colors are worked out in your
                    browser.
                </p>
            </LegalSection>

            <LegalSection title="If you don't sign in">
                <p>
                    Playlists you save without signing in are created on Hueify&apos;s own Spotify
                    account, where they&apos;re public. Hueify records the new playlist&apos;s ID,
                    the original playlist&apos;s ID and the time, but nothing about who saved it.
                    Details of public playlists may be cached to make pages load faster.
                </p>
            </LegalSection>

            <LegalSection title="Every visit">
                <ul>
                    <li>
                        <strong>Analytics.</strong> Hueify uses Umami to count visits. It records
                        the pages you open (including the ID of a playlist you view), the page you
                        came from, your browser, operating system, device type, screen size,
                        language and approximate location. Umami uses your IP address to work out
                        your location and tell visits apart, but doesn&apos;t keep it in the
                        analytics.
                    </li>
                    <li>
                        <strong>Server logs.</strong> The hosting provider handles your IP address
                        and keeps short-lived logs of requests and errors.
                    </li>
                    <li>
                        <strong>Artwork.</strong> Your browser loads some images directly from
                        Spotify, so Spotify receives your IP address.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection title="Cookies and browser storage">
                <p>
                    Hueify only sets cookies that are needed for signing in. A short-lived one
                    protects the sign-in itself, and another keeps you signed in for up to 7 days
                    after your last visit. You can block or delete cookies in your browser&apos;s
                    settings, but signing in won&apos;t work without them.
                </p>
                <p>
                    If you use the light and dark mode button, your choice is kept in your
                    browser&apos;s local storage and never leaves your browser.
                </p>
                <p>
                    The dashboard also remembers which greeting it last showed you, in your
                    browser&apos;s local and session storage. That never leaves your browser.
                </p>
                <p>
                    Umami doesn&apos;t use cookies, and no one else is allowed to set cookies
                    through Hueify. There are no ads or advertising trackers.
                </p>
            </LegalSection>

            <LegalSection title="Why Hueify uses your data">
                <ul>
                    <li>
                        <strong>To provide the service you asked for.</strong> Your Spotify details,
                        tokens, sign-in cookies and playlist records are used to sign you in, show
                        your playlists and save new ones. The lawful basis is contract. You
                        don&apos;t have to provide them, but you can&apos;t sign in without them.
                    </li>
                    <li>
                        <strong>
                            To keep Hueify secure and working, and see how it&apos;s used.
                        </strong>{' '}
                        This covers sign-in records, server logs and analytics. The lawful basis is
                        legitimate interests: running a reliable site and preventing abuse.
                    </li>
                </ul>
                <p>
                    Your data is never sold, used for advertising or used to make automated
                    decisions about you, and Hueify won&apos;t send you marketing emails.
                </p>
            </LegalSection>

            <LegalSection title="Who else handles your data">
                <ul>
                    <li>
                        <strong>Spotify</strong> provides sign-in and your playlists, and stores the
                        playlists you create.
                    </li>
                    <li>
                        <strong>Vercel</strong> hosts the site (
                        <a href="https://vercel.com/legal/dpa">data processing terms</a>).
                    </li>
                    <li>
                        <strong>Supabase</strong> hosts the database (
                        <a href="https://supabase.com/legal/dpa">data processing terms</a>).
                    </li>
                    <li>
                        <strong>Umami</strong> provides the analytics (
                        <a href="https://umami.is/dpa">data processing terms</a>).
                    </li>
                </ul>
                <p>
                    Hueify also uses Resend to email its owner when its own Spotify account stops
                    working. Those emails don&apos;t contain visitors&apos; data.
                </p>
                <p>
                    The site and database are hosted in the United States, so your data is
                    transferred outside the UK and the European Economic Area. The data processing
                    terms linked above explain the safeguards each provider uses for this.
                </p>
            </LegalSection>

            <LegalSection title="How long your data is kept">
                <p>
                    Your account, sign-in records and playlist records are kept until you delete
                    them. Signing out deletes the record of that sign-in. Records of playlists saved
                    without signing in are kept indefinitely, as they don&apos;t identify anyone.
                    Server logs and analytics are removed on the schedules set by Vercel and Umami.
                </p>
            </LegalSection>

            <LegalSection title="Disconnecting Spotify and deleting your data">
                <p>
                    Sign in, open your <Link href="/account">account page</Link> and choose
                    &ldquo;Disconnect and delete my data&rdquo;. This immediately deletes your
                    account, Spotify tokens, sign-in records and playlist records from Hueify&apos;s
                    database. Any copies in database backups are removed as those backups expire.
                </p>
                <p>
                    Playlists you saved stay in your Spotify account. To remove Hueify from your
                    list of connected apps as well, use{' '}
                    <a href="https://www.spotify.com/account/apps/">Spotify&apos;s app settings</a>.
                    Removing it there doesn&apos;t tell Hueify to delete your data, so use the
                    account page too.
                </p>
                <p>
                    If you can&apos;t sign in, email <ContactLink /> and your data will be deleted
                    within five days.
                </p>
            </LegalSection>

            <LegalSection title="Your rights">
                <p>
                    <strong>
                        You can object at any time to your data being used for legitimate interests,
                        which covers sign-in records, logs and analytics.
                    </strong>
                </p>
                <p>
                    You can also ask for a copy of your data, in a portable format if you like, or
                    ask for it to be corrected, deleted or restricted. Email <ContactLink /> and
                    you&apos;ll get a reply within one month.
                </p>
                <p>
                    If you&apos;re unhappy with how your data is handled, you can{' '}
                    <a href="https://ico.org.uk/make-a-complaint/">
                        complain to the Information Commissioner&apos;s Office
                    </a>{' '}
                    in the UK, or to the data protection authority where you live.
                </p>
            </LegalSection>

            <LegalSection title="Changes to this policy">
                <p>
                    If this policy changes, the new version will be posted here with a new date at
                    the top.
                </p>
            </LegalSection>
        </LegalPage>
    );
}
