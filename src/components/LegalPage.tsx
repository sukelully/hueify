import type { ReactNode } from 'react';

export const CONTACT_EMAIL = 'luke@sukelully.dev';

export function LegalPage({
    title,
    updated,
    children,
}: {
    title: string;
    updated: string;
    children: ReactNode;
}) {
    return (
        <main className="flex min-h-screen flex-col items-center px-6 pt-24 pb-16">
            <div className="w-full max-w-3xl space-y-8">
                <div className="space-y-2 text-center">
                    <h1 className="font-corben text-3xl font-bold">{title}</h1>
                    <p className="text-secondary-text text-sm">Last updated {updated}</p>
                </div>
                {children}
            </div>
        </main>
    );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="space-y-3">
            <h2 className="text-xl font-semibold">{title}</h2>
            <div className="space-y-3 text-gray-700 dark:text-gray-300 [&_a]:text-blue-600 [&_a]:underline dark:[&_a]:text-blue-400 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
                {children}
            </div>
        </section>
    );
}

export function ContactLink() {
    return <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}
