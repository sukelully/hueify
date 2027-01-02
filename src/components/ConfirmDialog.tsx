'use client';

import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

type ConfirmDialogProps = {
    title: string;
    children: ReactNode;
    confirmLabel: string;
    isPending?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export default function ConfirmDialog({
    title,
    children,
    confirmLabel,
    isPending = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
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
            aria-labelledby="confirm-title"
            aria-describedby="confirm-description"
            className="text-foreground m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg bg-white shadow-lg backdrop:bg-black/50 dark:bg-gray-800"
            onCancel={(e) => {
                e.preventDefault();
                if (!isPending) onCancel();
            }}
            onClick={(e) => {
                // Only the backdrop targets the dialog itself, the content fills the rest
                if (e.target === e.currentTarget && !isPending) onCancel();
            }}
        >
            <div className="flex flex-col p-6">
                <h2 id="confirm-title" className="mb-2 text-center text-lg font-bold">
                    {title}
                </h2>
                <div
                    id="confirm-description"
                    className="text-secondary-text text-center text-sm wrap-anywhere"
                >
                    {children}
                </div>
                <button
                    onClick={onConfirm}
                    disabled={isPending}
                    className="btn hover:bg-black-active active:bg-black-active mt-4 rounded-lg bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
                >
                    {confirmLabel}
                </button>
                <button
                    onClick={onCancel}
                    disabled={isPending}
                    className="mt-2 cursor-pointer rounded-lg bg-gray-200 px-4 py-2 duration-300 hover:bg-gray-300 active:bg-gray-300 disabled:opacity-50 dark:bg-gray-600 dark:hover:bg-gray-500 dark:active:bg-gray-500"
                >
                    Cancel
                </button>
            </div>
        </dialog>
    );
}
