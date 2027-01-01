import { beforeAll, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ConfirmSaveDialog from '../app/playlist/[id]/ConfirmSaveDialog';

// jsdom doesn't implement modal dialogs
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
        this.open = false;
    };
});

test('only creates the playlist once confirmed', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
        <ConfirmSaveDialog
            playlistName="my sun (Hueify)"
            trackCount={102}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );

    expect(screen.getByText('my sun (Hueify)')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Create playlist' }));
    expect(onConfirm).toHaveBeenCalledOnce();
});
