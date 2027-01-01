import Image from 'next/image';

export default function HueifiedIcon({ className = '' }: { className?: string }) {
    return (
        <Image
            src="/favicon/web-app-manifest-192x192.png"
            alt="Hueified"
            title="Sorted with Hueify"
            width={20}
            height={20}
            className={`h-5 w-5 ${className}`}
        />
    );
}
