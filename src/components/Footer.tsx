import Link from 'next/link';

export default function Footer() {
    return (
        <footer className="text-secondary-text flex justify-center gap-6 px-6 py-3 text-sm">
            <Link href="/privacy" className="hover:text-foreground">
                Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground">
                Terms
            </Link>
        </footer>
    );
}
