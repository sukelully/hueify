import Image from 'next/image';
import Link from 'next/link';
import HueifiedIcon from '@/components/HueifiedIcon';
import { DashboardPlaylist } from '@/types/spotify/userPlaylists';

interface PlaylistCardProps {
    playlist: DashboardPlaylist;
}

export default function PlaylistCard({ playlist }: PlaylistCardProps) {
    const trackCount = playlist.items?.total ?? 0;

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
                </div>

                <div className="flex flex-col gap-0.5 px-3 py-3">
                    <h3
                        className="truncate text-sm font-semibold md:text-base"
                        title={playlist.name}
                    >
                        {playlist.name}
                    </h3>
                    <div className="flex h-5 items-center justify-between gap-2">
                        <p className="text-secondary-text min-w-0 truncate text-xs md:text-sm">
                            {trackCount} {trackCount !== 1 ? 'tracks' : 'track'}
                        </p>
                        {playlist.isHueified && <HueifiedIcon className="shrink-0" />}
                    </div>
                </div>
            </Link>
        </li>
    );
}
