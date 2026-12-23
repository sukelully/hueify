import Image from 'next/image';
import Link from 'next/link';
import { SimplifiedPlaylistObject } from '@/types/spotify/userPlaylists';

interface PlaylistCardProps {
    playlist: SimplifiedPlaylistObject;
}

export default function PlaylistCard({ playlist }: PlaylistCardProps) {
    const isHueified = playlist.description?.toLowerCase().includes('hueify') ?? false;
    const trackCount = playlist.tracks.total;

    return (
        <li>
            <Link
                href={`/playlist/${playlist.id}`}
                className="group border-border bg-surface hover:bg-surface-hover flex h-full flex-col overflow-hidden rounded-xl border shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg active:translate-y-0"
            >
                <div className="relative aspect-square w-full flex-shrink-0 overflow-hidden">
                    <Image
                        src={playlist.images?.[0]?.url ?? '/spotify/spotify-green.png'}
                        alt={`${playlist.name} cover`}
                        sizes="(max-width: 768px) 50vw, 170px"
                        fill
                        className="object-cover transition duration-300 group-hover:scale-105"
                    />
                    {isHueified && (
                        <span className="bg-primary text-primary-foreground absolute top-2 right-2 rounded-full px-2 py-0.5 text-xs font-semibold shadow-md">
                            Hueified
                        </span>
                    )}
                </div>

                <div className="flex flex-col gap-0.5 px-3 py-3">
                    <h3
                        className="truncate text-sm font-semibold md:text-base"
                        title={playlist.name}
                    >
                        {playlist.name}
                    </h3>
                    <p className="text-secondary-text text-xs md:text-sm">
                        {trackCount} {trackCount !== 1 ? 'tracks' : 'track'}
                    </p>
                </div>
            </Link>
        </li>
    );
}
