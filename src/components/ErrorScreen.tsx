'use client';
import Link from 'next/link';

type ErrorScreenProps = {
    message?: string;
};

export default function ErrorScreen({ message = 'Something went wrong.' }: ErrorScreenProps) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4">
            <h1 className="font-corben text-4xl font-bold">Oops!</h1>
            <p className="text-secondary-text px-4 text-center text-xl">{message}</p>
            <Link
                href="/"
                className="btn hover:bg-black-active active:bg-black-active text-md flex min-w-[180px] justify-center rounded-full bg-black px-6 py-3 text-white sm:text-lg dark:bg-white dark:text-black"
            >
                <span>Go back home</span>
            </Link>
        </div>
    );
}
