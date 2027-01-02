import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactLink, LegalPage, LegalSection } from '@/components/LegalPage';

export const metadata: Metadata = { title: 'Terms of Use | Hueify' };

// Spotify's Developer Terms (section V.11) set out what "Spotify" below has to cover:
// https://developer.spotify.com/terms
export default function TermsPage() {
    return (
        <LegalPage title="Terms of Use" updated="2 January 2027">
            <LegalSection title="About these terms">
                <p>
                    These terms are an agreement between you and Luke Sullivan, who runs Hueify. By
                    signing in or using Hueify, you agree to them. If you don&apos;t agree, please
                    don&apos;t use Hueify. The <Link href="/privacy">Privacy Policy</Link> explains
                    how your data is used.
                </p>
            </LegalSection>

            <LegalSection title="What Hueify does">
                <p>
                    Hueify sorts Spotify playlists by the color of their artwork and saves the
                    result as a new playlist. It&apos;s free, and never changes or deletes your
                    existing playlists. Playlists saved without signing in are public, belong to
                    Hueify&apos;s Spotify account and may be removed.
                </p>
            </LegalSection>

            <LegalSection title="Using Hueify fairly">
                <p>
                    Only connect a Spotify account that belongs to you, and keep to Spotify&apos;s
                    own terms. Don&apos;t use Hueify to break the law, overload it with automated
                    requests, or try to get into other people&apos;s accounts or data.
                </p>
            </LegalSection>

            <LegalSection title="Spotify">
                <p>
                    Hueify uses Spotify&apos;s platform but isn&apos;t made or endorsed by Spotify.
                    In these terms, &ldquo;Spotify&apos;s services&rdquo; means the Spotify
                    platform, the Spotify service and Spotify content. You agree that:
                </p>
                <ul>
                    <li>
                        Hueify makes no warranties or representations on Spotify&apos;s behalf. All
                        implied warranties about Spotify&apos;s services are disclaimed, including
                        merchantability, fitness for a particular purpose and non-infringement.
                    </li>
                    <li>
                        You won&apos;t modify Spotify&apos;s services or create derivative works
                        from them.
                    </li>
                    <li>
                        You won&apos;t decompile, reverse-engineer or disassemble Spotify&apos;s
                        services, or otherwise reduce them to source code or another human-readable
                        form, to the fullest extent the law allows.
                    </li>
                    <li>
                        Luke Sullivan is responsible for Hueify. Third parties, including Spotify,
                        have no liability for it.
                    </li>
                    <li>
                        Spotify is a third-party beneficiary of these terms and can enforce them
                        directly.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection title="No guarantees">
                <p>
                    Hueify is provided as it is. It may have mistakes, change, or stop working at
                    any time, including when Spotify changes its platform. As far as the law allows,
                    Luke Sullivan isn&apos;t liable for losses that come from using Hueify or from
                    it being unavailable.
                </p>
                <p>
                    Nothing in these terms limits liability that can&apos;t legally be limited, such
                    as for fraud or for death or injury caused by negligence, or takes away your
                    rights as a consumer.
                </p>
            </LegalSection>

            <LegalSection title="Ending this agreement">
                <p>
                    You can stop using Hueify at any time, and delete your data from your{' '}
                    <Link href="/account">account page</Link>. Your access may be removed if you
                    break these terms or if Hueify closes.
                </p>
            </LegalSection>

            <LegalSection title="Changes and contact">
                <p>
                    If these terms change, the new version will be posted here with a new date at
                    the top. Email <ContactLink /> with any questions.
                </p>
            </LegalSection>
        </LegalPage>
    );
}
