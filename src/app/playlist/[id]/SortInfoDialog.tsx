'use client';

import { useEffect, useRef } from 'react';
import { SORT_DESCRIPTIONS, SORT_MODES } from '@/utils/colorSorting';
import type { SortMode } from '@/utils/colorSorting';

export default function SortInfoDialog({ onClose }: { onClose: () => void }) {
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
            aria-labelledby="sort-info-title"
            className="text-foreground m-auto w-[calc(100%-2rem)] max-w-md rounded-lg bg-white shadow-lg backdrop:bg-black/50 dark:bg-gray-800"
            onCancel={(e) => {
                e.preventDefault();
                onClose();
            }}
            onClick={(e) => {
                // Only the backdrop targets the dialog itself, the content fills the rest
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="relative p-6">
                <button
                    type="button"
                    aria-label="Close"
                    onClick={onClose}
                    className="text-secondary-text hover:text-foreground absolute top-4 right-4 cursor-pointer rounded-full p-2 duration-300 hover:bg-gray-200 active:bg-gray-200 dark:hover:bg-gray-700 dark:active:bg-gray-700"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>
                <h2 id="sort-info-title" className="mb-4 text-center text-lg font-bold">
                    Sort options
                </h2>
                <dl className="space-y-3 text-sm">
                    {(Object.keys(SORT_MODES) as SortMode[]).map((mode) => (
                        <div key={mode}>
                            <dt className="font-semibold">{SORT_MODES[mode]}</dt>
                            <dd className="text-secondary-text">{SORT_DESCRIPTIONS[mode]}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </dialog>
    );
}
