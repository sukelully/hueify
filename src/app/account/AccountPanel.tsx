'use client';

import { useState } from 'react';
import Link from 'next/link';
import ConfirmDialog from '@/components/ConfirmDialog';
import { CONTACT_EMAIL } from '@/components/LegalPage';
import { deleteUser } from '@/lib/auth-client';

const linkClass = 'text-blue-600 underline dark:text-blue-400';

export default function AccountPanel({ name, email }: { name: string; email: string }) {
    const [isConfirming, setIsConfirming] = useState(false);
    const [status, setStatus] = useState<'idle' | 'deleting' | 'deleted' | 'failed'>('idle');

    async function handleDelete() {
        setStatus('deleting');
        try {
            const { error } = await deleteUser();
            setStatus(error ? 'failed' : 'deleted');
        } catch {
            setStatus('failed');
        }
        setIsConfirming(false);
    }

    return (
        <main className="flex min-h-screen flex-col items-center px-6 pt-24 pb-16">
            <div className="w-full max-w-xl space-y-8">
                <h1 className="font-corben text-center text-3xl font-bold">Account</h1>

                {status === 'deleted' ? (
                    <section role="status" className="space-y-3">
                        <h2 className="text-xl font-semibold">Your data has been deleted</h2>
                        <p className="text-secondary-text">
                            Hueify no longer has access to your Spotify account. You can also remove
                            it from the connected apps in{' '}
                            <a href="https://www.spotify.com/account/apps/" className={linkClass}>
                                Spotify&apos;s settings
                            </a>
                            .
                        </p>
                    </section>
                ) : (
                    <>
                        <section className="space-y-3">
                            <h2 className="text-xl font-semibold">Connected Spotify account</h2>
                            <p className="text-secondary-text wrap-anywhere">
                                {name}
                                <br />
                                {email}
                            </p>
                        </section>

                        <section className="space-y-3">
                            <h2 className="text-xl font-semibold">Delete your data</h2>
                            <p className="text-secondary-text">
                                This disconnects Spotify and permanently deletes your account from
                                Hueify. Playlists you&apos;ve saved will stay in Spotify. The{' '}
                                <Link href="/privacy" className={linkClass}>
                                    Privacy Policy
                                </Link>{' '}
                                lists what Hueify stores.
                            </p>
                            <button
                                onClick={() => setIsConfirming(true)}
                                className="btn rounded-lg bg-red-700 px-4 py-2 text-white hover:bg-red-800 active:bg-red-800"
                            >
                                Disconnect and delete my data
                            </button>
                            {status === 'failed' && (
                                <p role="alert" className="text-red-700 dark:text-red-400">
                                    Your data couldn&apos;t be deleted. Please try again, or email{' '}
                                    <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                                        {CONTACT_EMAIL}
                                    </a>
                                    .
                                </p>
                            )}
                        </section>
                    </>
                )}
            </div>

            {isConfirming && (
                <ConfirmDialog
                    title="Delete your data?"
                    confirmLabel={status === 'deleting' ? 'Deleting…' : 'Delete my data'}
                    isPending={status === 'deleting'}
                    onConfirm={handleDelete}
                    onCancel={() => setIsConfirming(false)}
                >
                    Your Hueify account will be deleted and you&apos;ll be signed out on every
                    device. This can&apos;t be undone.
                </ConfirmDialog>
            )}
        </main>
    );
}
