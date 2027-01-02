import type { Metadata } from 'next';
import { geistSans, geistMono, corben } from '@/lib/fonts';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { SourceLink } from '@/components/SourceLink';
import { themeScript } from '@/utils/theme';
import '@/styles/globals.css';

export const metadata: Metadata = {
    title: 'Hueify',
    description: 'Sort your Spotify playlists by color!',
    manifest: '/manifest.json',
    icons: {
        icon: [
            { url: '/favicon.ico', type: 'image/x-icon', sizes: '48x48' },
            { url: '/favicon/icon.svg', type: 'image/svg+xml', sizes: 'any' },
            { url: '/favicon/icon-96x96.png', type: 'image/png', sizes: '96x96' },
        ],
        apple: { url: '/favicon/apple-icon.png', type: 'image/png', sizes: '180x180' },
    },
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="min-w-[280px] md:scroll-smooth" suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeScript }} />
                <meta name="apple-mobile-web-app-title" content="Hueify" />
                <script
                    defer
                    src="https://cloud.umami.is/script.js"
                    data-website-id="fa7f704c-1386-437d-8814-9a13f0ed03bd"
                ></script>
            </head>
            <body
                className={`${geistSans.variable} ${geistMono.variable} ${corben.variable} antialiased`}
            >
                <Header />
                {children}
                <Footer />
                <SourceLink />
            </body>
        </html>
    );
}
