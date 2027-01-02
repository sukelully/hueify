import ConfirmDialog from '@/components/ConfirmDialog';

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
    return (
        <ConfirmDialog
            title="Create a new playlist?"
            confirmLabel="Create playlist"
            onConfirm={onConfirm}
            onCancel={onCancel}
        >
            This will add <span className="text-foreground font-semibold">{playlistName}</span> to
            Spotify with {trackCount} {trackCount !== 1 ? 'tracks' : 'track'}. Your original
            playlist won&apos;t be changed.
        </ConfirmDialog>
    );
}
