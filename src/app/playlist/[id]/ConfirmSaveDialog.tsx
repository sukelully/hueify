'use client';

import { useEffect, useRef } from 'react';

type ConfirmSaveDialogProps = {
    playlistName: string;
    trackCount: number;
    onConfirm: () => void;
    onCancel: () => void;
};

export default function ConfirmSaveDialog({
    playlistName,
    trackCount,
    onConfirm,
    onCancel,
}: ConfirmSaveDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    // showModal gives us the focus trap, Escape handling and backdrop
    useEffect(() => {
        const dialog = dialogRef.current;
        dialog?.showModal();
        return () => dialog?.close();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="confirm-save-title"
            aria-describedby="confirm-save-description"
            className="text-foreground m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg bg-white shadow-lg backdrop:bg-black/50 dark:bg-gray-800"
            onCancel={(e) => {
                e.preventDefault();
                onCancel();
            }}
            onClick={(e) => {
                // Only the backdrop targets the dialog itself, the content fills the rest
                if (e.target === e.currentTarget) onCancel();
            }}
        >
            <div className="flex flex-col p-6">
                <h2 id="confirm-save-title" className="mb-2 text-center text-lg font-bold">
                    Create a new playlist?
                </h2>
                <p
                    id="confirm-save-description"
                    className="text-secondary-text text-center text-sm wrap-anywhere"
                >
                    This will add{' '}
                    <span className="text-foreground font-semibold">{playlistName}</span> to Spotify
                    with {trackCount} {trackCount !== 1 ? 'tracks' : 'track'}. Your original
                    playlist won&apos;t be changed.
                </p>
                <button
                    onClick={onConfirm}
                    className="btn hover:bg-black-active active:bg-black-active mt-4 rounded-lg bg-black px-4 py-2 text-white dark:bg-white dark:text-black"
                >
                    Create playlist
                </button>
                <button
                    onClick={onCancel}
                    className="mt-2 cursor-pointer rounded-lg bg-gray-200 px-4 py-2 duration-300 hover:bg-gray-300 active:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 dark:active:bg-gray-500"
                >
                    Cancel
                </button>
            </div>
        </dialog>
    );
}
